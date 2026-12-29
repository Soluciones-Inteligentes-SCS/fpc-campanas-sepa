package pe.fpc.campanas.core.data.repository

import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.database.dao.WorkdayDao
import pe.fpc.campanas.core.database.entity.WorkdayEntity
import pe.fpc.campanas.core.model.Workday
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID
import kotlin.time.Clock
import kotlin.time.Instant

/**
 * El día de trabajo (lo que queda de la jornada). Se crea solo con el primer registro del día
 * y no bloquea nada: solo agrupa (FM-11).
 */
interface WorkdayRepository {
    /** El día de hoy del usuario actual; lo crea si no existe. `null` sin sesión. */
    suspend fun today(): Workday?
}

internal class DefaultWorkdayRepository(
    private val dao: WorkdayDao,
    private val session: SessionStorage,
    private val clock: Clock = TrustedClock,
    private val zone: ZoneId = ZoneId.systemDefault(),
) : WorkdayRepository {

    override suspend fun today(): Workday? {
        val user = session.currentUser() ?: return null
        val start = LocalDate.now(zone).atStartOfDay(zone).toInstant().toEpochMilli()
        val end = start + DAY_MS
        dao.findBetween(user.id, start, end)?.let { return it.toModel() }
        val entity = WorkdayEntity(
            id = UUID.randomUUID().toString(),
            userId = user.id,
            openedAtMillis = clock.now().toEpochMilliseconds(),
            closedAtMillis = null,
            syncState = "PENDING",
        )
        dao.upsert(entity)
        return entity.toModel()
    }

    private companion object {
        const val DAY_MS = 24 * 60 * 60 * 1000L
    }
}

private fun WorkdayEntity.toModel() = Workday(
    id = id,
    userId = userId,
    openedAt = Instant.fromEpochMilliseconds(openedAtMillis),
    closedAt = closedAtMillis?.let(Instant::fromEpochMilliseconds),
)
