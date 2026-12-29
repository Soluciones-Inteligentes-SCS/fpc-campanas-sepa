package pe.fpc.campanas.core.data.repository

import pe.fpc.campanas.core.data.time.TrustedClock
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import pe.fpc.campanas.core.data.files.RecordFileStore
import pe.fpc.campanas.core.data.mapper.mergeServer
import pe.fpc.campanas.core.data.mapper.server
import pe.fpc.campanas.core.data.mapper.toEntity
import pe.fpc.campanas.core.data.mapper.toModel
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.database.dao.RecordDao
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.ResultOrigin
import pe.fpc.campanas.core.model.SyncState
import kotlin.time.Clock

/**
 * Fichas del padrón y del teléfono. Las propias nunca se borran (D09). Una ficha guardada se
 * corrige por sección, en cualquier momento (FM-53): nada lo bloquea en el teléfono, solo las
 * reglas del servidor.
 */
interface RecordRepository {
    /** El padrón, los registros guardados y los borradores propios, del más reciente al más antiguo. */
    val records: Flow<List<BeneficiaryRecord>>

    fun observe(id: String): Flow<BeneficiaryRecord?>

    suspend fun get(id: String): BeneficiaryRecord?

    /** Guarda el avance de un registro nuevo (RM-26). */
    suspend fun saveDraft(record: BeneficiaryRecord)

    /** Guarda el registro nuevo y lo deja pendiente de enviar. */
    suspend fun save(record: BeneficiaryRecord): BeneficiaryRecord

    suspend fun discardDraft(id: String)

    /**
     * Cambia una sola sección de una ficha guardada y la deja pendiente de enviar. Devuelve la
     * ficha actualizada, o `null` si no existe.
     */
    suspend fun saveSection(
        id: String,
        section: RecordSection,
        transform: (BeneficiaryRecord) -> BeneficiaryRecord,
    ): BeneficiaryRecord?

    /** La misma persona (tipo y número de documento) en cualquier campaña. */
    suspend fun findByDocument(type: DocumentType, number: String): List<BeneficiaryRecord>

    /** Resuelve el conflicto de una sección: [keepMine] reenvía lo de este teléfono. */
    suspend fun resolveConflict(id: String, keepMine: Boolean)

    /** Vuelve a intentar el envío de una ficha que el servidor rechazó, después de corregirla. */
    suspend fun retry(id: String)

    /** Guarda la firma y devuelve su ruta. */
    suspend fun storeSignature(recordId: String, png: ByteArray): String

    fun newAudioPath(recordId: String): String

    fun deleteFile(path: String)

    fun freeStorageBytes(): Long
}

internal class DefaultRecordRepository(
    private val dao: RecordDao,
    private val session: SessionStorage,
    private val files: RecordFileStore,
    private val clock: Clock = TrustedClock,
) : RecordRepository {

    // Los borradores de otra persona que usó este teléfono no se muestran (D32).
    override val records: Flow<List<BeneficiaryRecord>> = combine(dao.observeAll(), session.user) { rows, user ->
        rows.filter { it.status == RecordStatus.SAVED.name || it.userId == user?.id }.map { it.toModel() }
    }

    override fun observe(id: String) = dao.observe(id).map { it?.toModel() }

    override suspend fun get(id: String) = dao.get(id)?.toModel()

    override suspend fun saveDraft(record: BeneficiaryRecord) {
        val existing = dao.get(record.id)
        if (existing?.status == RecordStatus.SAVED.name) return
        dao.upsert(record.copy(status = RecordStatus.DRAFT, updatedAt = clock.now()).toEntity(existing))
    }

    override suspend fun save(record: BeneficiaryRecord): BeneficiaryRecord {
        val existing = dao.get(record.id)
        val saved = record.copy(
            status = RecordStatus.SAVED,
            syncState = SyncState.PENDING,
            syncError = null,
            updatedAt = clock.now(),
            examResultOrigins = record.examResults.keys.associateWith { ResultOrigin.FIELD },
        )
        dao.upsert(saved.toEntity(existing))
        return saved
    }

    override suspend fun discardDraft(id: String) {
        val draft = dao.get(id) ?: return
        if (draft.status != RecordStatus.DRAFT.name) return
        draft.signaturePath?.let(files::delete)
        draft.audioPath?.let(files::delete)
        dao.deleteDraft(id)
    }

    override suspend fun saveSection(
        id: String,
        section: RecordSection,
        transform: (BeneficiaryRecord) -> BeneficiaryRecord,
    ): BeneficiaryRecord? {
        val entity = dao.get(id) ?: return null
        val before = entity.toModel()
        val changed = transform(before)
        val origins = if (section == RecordSection.EXAMS) {
            val stamped = changed.examResults.mapValues { (exam, result) ->
                if (before.examResults[exam] == result) before.examResultOrigins[exam] ?: ResultOrigin.FIELD else ResultOrigin.FIELD
            }
            stamped
        } else {
            changed.examResultOrigins
        }
        val updated = changed.copy(
            updatedAt = clock.now(),
            syncState = SyncState.PENDING,
            syncError = null,
            examResultOrigins = origins,
            updatedByName = session.currentUser()?.name ?: changed.updatedByName,
            // Si el servidor aún no la tiene, viaja completa en el alta; si la tiene, solo esta sección.
            dirtySections = if (entity.uploaded) before.dirtySections + section else before.dirtySections,
        )
        dao.upsert(updated.toEntity(entity))
        return updated
    }

    override suspend fun findByDocument(type: DocumentType, number: String): List<BeneficiaryRecord> =
        dao.findByDocument(type.name, number).map { it.toModel() }

    override suspend fun resolveConflict(id: String, keepMine: Boolean) {
        val entity = dao.get(id) ?: return
        val conflict = entity.conflict ?: return
        val section = RecordSection.fromWire(conflict.section) ?: return
        val updated = if (keepMine) {
            // Se reenvía lo de este teléfono sobre la versión que tiene el servidor.
            entity.copy(
                sectionVersions = entity.sectionVersions + (section.wire to conflict.serverVersion),
                conflict = null, syncState = SyncState.PENDING.name, syncError = null,
            )
        } else {
            mergeServer(
                entity.copy(dirtySections = entity.dirtySections - section.wire, conflict = null, syncError = null),
                conflict.server(),
            )
        }
        dao.upsert(updated)
    }

    override suspend fun retry(id: String) {
        val entity = dao.get(id) ?: return
        dao.upsert(entity.copy(syncState = SyncState.PENDING.name, syncError = null))
    }

    override suspend fun storeSignature(recordId: String, png: ByteArray): String {
        val file = files.newSignatureFile(recordId)
        file.writeBytes(png)
        return file.path
    }

    override fun newAudioPath(recordId: String): String = files.newAudioFile(recordId).path

    override fun deleteFile(path: String) = files.delete(path)

    override fun freeStorageBytes(): Long = files.freeBytes()
}
