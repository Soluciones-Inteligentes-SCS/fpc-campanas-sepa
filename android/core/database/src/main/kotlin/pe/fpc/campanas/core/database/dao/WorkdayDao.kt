package pe.fpc.campanas.core.database.dao

import androidx.room.Dao
import androidx.room.Query
import androidx.room.Upsert
import pe.fpc.campanas.core.database.entity.WorkdayEntity

/** El día de trabajo: se crea solo con el primer registro y no bloquea nada. */
@Dao
interface WorkdayDao {
    @Query("SELECT * FROM workdays WHERE userId = :userId AND openedAtMillis >= :fromMillis AND openedAtMillis < :toMillis ORDER BY openedAtMillis LIMIT 1")
    suspend fun findBetween(userId: String, fromMillis: Long, toMillis: Long): WorkdayEntity?

    @Query("SELECT * FROM workdays WHERE syncState != 'SYNCED'")
    suspend fun pendingUpload(): List<WorkdayEntity>

    @Query("UPDATE workdays SET syncState = 'SYNCED' WHERE id = :id AND openedAtMillis = :openedAt AND closedAtMillis IS :closedAt")
    suspend fun markSynced(id: String, openedAt: Long, closedAt: Long?)

    @Upsert
    suspend fun upsert(workday: WorkdayEntity)
}
