package pe.fpc.campanas.core.data.repository

import pe.fpc.campanas.core.data.time.TrustedClock
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.files.RecordFileStore
import pe.fpc.campanas.core.data.mapper.mergeServer
import pe.fpc.campanas.core.data.mapper.sectionValues
import pe.fpc.campanas.core.data.mapper.toConflict
import pe.fpc.campanas.core.data.mapper.toDto
import pe.fpc.campanas.core.data.remote.PatchError
import pe.fpc.campanas.core.data.remote.RecordPatchDto
import pe.fpc.campanas.core.data.remote.RecordRemoteDataSource
import pe.fpc.campanas.core.data.remote.WorkdayDto
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.database.dao.RecordDao
import pe.fpc.campanas.core.database.dao.WorkdayDao
import pe.fpc.campanas.core.database.entity.RecordEntity
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SyncState
import kotlin.time.Clock
import kotlin.time.Instant

/** Lo que muestra el estado de envío (FM-70): siempre visible, nunca interrumpe. */
data class SyncStatus(
    val online: Boolean = true,
    val syncing: Boolean = false,
    /** Fichas con algo por enviar. */
    val pending: Int = 0,
    /** Rechazadas por el servidor o en conflicto: requieren al promotor. */
    val problems: Int = 0,
    val lastPushAt: Instant? = null,
    val lastCatalogAt: Instant? = null,
    val lastRosterAt: Instant? = null,
    /** La sesión ya no se renueva: hay que volver a ingresar para enviar. */
    val sessionExpired: Boolean = false,
    /** Lo más antiguo sin enviar (para el aviso de 24 h, FM-74). */
    val oldestPendingAt: Instant? = null,
)

/**
 * Envío de lo hecho en el teléfono y descarga de campañas y padrón (06 - Cambios de contrato).
 * Altas completas por PUT; correcciones por sección con PATCH y control de versión.
 *
 * Pendiente: mover el envío automático a WorkManager para que siga con la app cerrada.
 */
interface SyncRepository {
    val status: Flow<SyncStatus>

    /** Envía lo pendiente y luego baja campañas, catálogos y padrón. */
    suspend fun syncAll(): EmptyResult<DataError.Network>

    /** Envía solo lo pendiente. */
    suspend fun pushPending(): EmptyResult<DataError.Network>

    /** Lanza [syncAll] en segundo plano si hay red. No bloquea a quien llama. */
    fun requestSync()

    /** Lanza [pushPending] en segundo plano si hay red (después de guardar). */
    fun requestPush()
}

internal class DefaultSyncRepository(
    private val remote: RecordRemoteDataSource,
    private val campaigns: CampaignRepository,
    private val recordDao: RecordDao,
    private val workdayDao: WorkdayDao,
    private val session: SessionStorage,
    private val files: RecordFileStore,
    private val connectivity: ConnectivityObserver,
    private val appScope: CoroutineScope,
    private val enqueueUpload: () -> Unit,
    private val clock: Clock = TrustedClock,
) : SyncRepository {

    private val mutex = Mutex()
    private val syncing = MutableStateFlow(false)

    override val status: Flow<SyncStatus> = combine(
        combine(recordDao.observeAll(), session.user) { rows, user -> rows to user?.id },
        connectivity.isOnline,
        syncing,
        combine(session.lastPushAt, session.lastSyncAt, session.lastRosterAt) { a, b, c -> Triple(a, b, c) },
        session.sessionExpired,
    ) { (rows, userId), online, busy, (push, catalog, roster), expired ->
        val saved = rows.filter { it.status == RecordStatus.SAVED.name }
        val problems = saved.filter { it.conflict != null || it.syncState == SyncState.FAILED.name }
        val pending = saved.filter { r ->
            r !in problems && (
                (!r.uploaded && r.userId == userId) || r.dirtySections.isNotEmpty() ||
                    (r.userId == userId && r.syncState != SyncState.SYNCED.name)
                )
        }
        SyncStatus(
            online = online,
            syncing = busy,
            pending = pending.size,
            problems = problems.size,
            lastPushAt = push,
            lastCatalogAt = catalog,
            lastRosterAt = roster,
            sessionExpired = expired,
            oldestPendingAt = pending.minOfOrNull { it.updatedAtMillis }?.let(Instant::fromEpochMilliseconds),
        )
    }

    override suspend fun syncAll(): EmptyResult<DataError.Network> {
        if (!connectivity.isOnlineNow()) return Result.Failure(DataError.Network.NO_INTERNET)
        val push = pushPending()
        if (push is Result.Failure) return push
        val catalog = campaigns.sync()
        if (catalog is Result.Failure) return catalog
        return pullRoster()
    }

    override fun requestSync() {
        if (!connectivity.isOnlineNow()) return
        appScope.launch { syncAll() }
    }

    override fun requestPush() = enqueueUpload()

    override suspend fun pushPending(): EmptyResult<DataError.Network> = mutex.withLock {
        val user = session.currentUser() ?: return Result.Success(Unit)
        syncing.value = true
        try {
            upload(user.id)
        } finally {
            syncing.value = false
        }
    }

    private suspend fun upload(userId: String): EmptyResult<DataError.Network> {
        val deviceId = session.deviceId()
        for (workday in workdayDao.pendingUpload()) {
            val dto = WorkdayDto(
                clientId = workday.id,
                openedAt = Instant.fromEpochMilliseconds(workday.openedAtMillis).toString(),
                closedAt = workday.closedAtMillis?.let { Instant.fromEpochMilliseconds(it).toString() },
                deviceId = deviceId,
            )
            when (val r = remote.putWorkday(dto)) {
                is Result.Failure -> return r
                is Result.Success -> workdayDao.markSynced(workday.id, workday.openedAtMillis, workday.closedAtMillis)
            }
        }

        for (record in recordDao.pendingUpload(userId)) {
            val result = when {
                !record.uploaded -> pushNew(record)
                record.dirtySections.isNotEmpty() -> pushSections(record)
                else -> pushFiles(record)
            }
            if (result is Result.Failure) return result
        }
        if (recordDao.pendingUpload(userId).isEmpty()) session.setLastPush(clock.now())
        return Result.Success(Unit)
    }

    /** Alta completa, luego firma y audio. */
    private suspend fun pushNew(record: RecordEntity): EmptyResult<DataError.Network> {
        when (val r = remote.putRecord(record.toDto())) {
            is Result.Failure -> return r
            is Result.Success -> r.data?.let { rejected ->
                recordDao.upsert(record.copy(syncState = SyncState.FAILED.name, syncError = rejected.code ?: "REJECTED"))
                return Result.Success(Unit)
            }
        }
        val files = uploadFiles(record)
        if (files is Result.Failure) {
            // El servidor ya tiene la ficha: lo que falte se reintenta como archivo.
            markUploaded(record, synced = false)
            return files
        }
        markUploaded(record, synced = true)
        return Result.Success(Unit)
    }

    private suspend fun markUploaded(sent: RecordEntity, synced: Boolean) {
        val current = recordDao.get(sent.id) ?: return
        // Si cambió mientras se enviaba, vuelve a ir completo en la próxima vuelta.
        val unchanged = current.updatedAtMillis == sent.updatedAtMillis
        // Al crear la ficha, el servidor deja cada sección en la versión 1. Sin esto, la primera
        // corrección por sección (p. ej. firmar después de guardar) iría con base 0 y chocaría.
        val created = unchanged && !sent.uploaded && current.sectionVersions.isEmpty()
        recordDao.upsert(
            current.copy(
                uploaded = unchanged,
                sectionVersions = if (created) RecordSection.entries.associate { it.wire to 1 } else current.sectionVersions,
                syncState = if (unchanged && synced) SyncState.SYNCED.name else SyncState.PENDING.name,
                signatureUploaded = current.signatureUploaded || (synced && sentFile(sent.signaturePath, current.signaturePath)),
                audioUploaded = current.audioUploaded || (synced && sentFile(sent.audioPath, current.audioPath)),
                syncError = null,
            ),
        )
    }

    private fun sentFile(sent: String?, current: String?) = sent != null && sent == current

    /** Correcciones por sección. Un conflicto o un rechazo detienen solo esta ficha. */
    private suspend fun pushSections(record: RecordEntity): EmptyResult<DataError.Network> {
        for (wire in record.dirtySections) {
            val section = RecordSection.fromWire(wire) ?: continue
            val current = recordDao.get(record.id) ?: return Result.Success(Unit)
            if (wire !in current.dirtySections) continue
            val values = current.sectionValues(section)
            val patch = RecordPatchDto(section.wire, current.sectionVersions[wire] ?: 0, values)
            when (val r = remote.patchSection(record.id, patch)) {
                is Result.Success -> {
                    val latest = recordDao.get(record.id) ?: return Result.Success(Unit)
                    // Si se volvió a editar mientras viajaba, la sección sigue pendiente.
                    val stillDirty = latest.sectionValues(section) != values
                    val base = latest.copy(dirtySections = if (stillDirty) latest.dirtySections else latest.dirtySections - wire)
                    var merged = mergeServer(base, r.data)
                    if (stillDirty) {
                        merged = merged.copy(sectionVersions = merged.sectionVersions + (wire to (r.data.sectionVersions[wire] ?: 0)))
                    }
                    recordDao.upsert(merged)
                    if (section == RecordSection.CONSENT) {
                        val files = uploadFiles(merged)
                        if (files is Result.Failure) return files
                        recordDao.get(record.id)?.let {
                            recordDao.upsert(it.copy(signatureUploaded = it.signatureUploaded || sentFile(merged.signaturePath, it.signaturePath)))
                        }
                    }
                }
                is Result.Failure -> when (val e = r.error) {
                    is PatchError.Network -> return Result.Failure(e.error)
                    is PatchError.Conflict -> {
                        recordDao.upsert(current.copy(conflict = e.current.toConflict(section), syncState = SyncState.FAILED.name))
                        return Result.Success(Unit)
                    }
                    is PatchError.Rejected -> {
                        if (e.code == RECORD_NOT_FOUND) {
                            // El servidor no tiene la ficha (se borró o se reinició): va otra vez completa.
                            val again = current.copy(
                                uploaded = false,
                                sectionVersions = emptyMap(),
                                dirtySections = emptyList(),
                                conflict = null,
                                signatureUploaded = false,
                                audioUploaded = false,
                                syncState = SyncState.PENDING.name,
                                syncError = null,
                            )
                            recordDao.upsert(again)
                            return pushNew(again)
                        }
                        recordDao.upsert(current.copy(syncState = SyncState.FAILED.name, syncError = e.code ?: "REJECTED"))
                        return Result.Success(Unit)
                    }
                }
            }
        }
        val after = recordDao.get(record.id) ?: return Result.Success(Unit)
        return pushFiles(after)
    }

    /** Firma o audio propios que faltan. */
    private suspend fun pushFiles(record: RecordEntity): EmptyResult<DataError.Network> {
        val r = uploadFiles(record)
        if (r is Result.Failure) return r
        val current = recordDao.get(record.id) ?: return Result.Success(Unit)
        recordDao.upsert(
            current.copy(
                signatureUploaded = current.signatureUploaded || sentFile(record.signaturePath, current.signaturePath),
                audioUploaded = current.audioUploaded || sentFile(record.audioPath, current.audioPath),
                syncState = if (current.dirtySections.isEmpty()) SyncState.SYNCED.name else current.syncState,
            ),
        )
        return Result.Success(Unit)
    }

    private suspend fun uploadFiles(record: RecordEntity): EmptyResult<DataError.Network> {
        val signaturePath = record.signaturePath
        if (signaturePath != null && !record.signatureUploaded && record.consentStatus == "SIGNED") {
            files.read(signaturePath)?.let { png ->
                (remote.putSignature(record.id, png) as? Result.Failure)?.let { return it }
            }
        }
        val audioPath = record.audioPath
        if (audioPath != null && !record.audioUploaded) {
            files.read(audioPath)?.let { audio ->
                (remote.putAudio(record.id, audio, record.audioDurationMs ?: 0) as? Result.Failure)?.let { return it }
            }
        }
        return Result.Success(Unit)
    }

    /** Baja el padrón y lo mezcla con lo local sin pisar ediciones pendientes. */
    private suspend fun pullRoster(): EmptyResult<DataError.Network> = mutex.withLock {
        val response = when (val r = remote.participants()) {
            is Result.Failure -> return r
            is Result.Success -> r.data
        }
        val user = session.currentUser()
        val ids = response.participants.map { it.clientId }
        recordDao.replaceRoster(ids, user?.id.orEmpty()) { locals ->
            response.participants.map { mergeServer(locals[it.clientId], it) }
        }
        session.setLastRoster(clock.now())
        Result.Success(Unit)
    }
}

private const val RECORD_NOT_FOUND = "RECORD_NOT_FOUND"
