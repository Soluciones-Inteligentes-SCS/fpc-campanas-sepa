package pe.fpc.campanas.core.database.dao

import androidx.room.Dao
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow
import pe.fpc.campanas.core.database.entity.RecordEntity

/**
 * Fichas del teléfono y del padrón en una sola tabla. Las propias nunca se borran (D09); las
 * del padrón que ya no vienen del servidor y no tienen cambios locales, sí.
 */
@Dao
interface RecordDao {
    @Query("SELECT * FROM records ORDER BY createdAtMillis DESC")
    fun observeAll(): Flow<List<RecordEntity>>

    @Query("SELECT * FROM records WHERE id = :id")
    fun observe(id: String): Flow<RecordEntity?>

    @Query("SELECT * FROM records WHERE id = :id")
    suspend fun get(id: String): RecordEntity?

    @Query("SELECT * FROM records WHERE id IN (:ids)")
    suspend fun getAll(ids: List<String>): List<RecordEntity>

    @Upsert
    suspend fun upsert(record: RecordEntity)

    @Upsert
    suspend fun upsertAll(records: List<RecordEntity>)

    @Query("DELETE FROM records WHERE id = :id AND status = 'DRAFT'")
    suspend fun deleteDraft(id: String)

    /** Misma persona (tipo y número de documento) en cualquier campaña. */
    @Query(
        "SELECT * FROM records WHERE documentType = :type AND dni = :number AND status = 'SAVED' " +
            "ORDER BY createdAtMillis DESC",
    )
    suspend fun findByDocument(type: String, number: String): List<RecordEntity>

    /**
     * Lo que hay que enviar: altas propias que el servidor no tiene, ediciones por sección de
     * cualquier ficha, y firmas o audios propios sin subir.
     */
    @Query(
        "SELECT * FROM records WHERE status = 'SAVED' AND conflict IS NULL AND (" +
            "(uploaded = 0 AND userId = :userId) OR (uploaded = 1 AND dirtySections != '[]') OR " +
            "(uploaded = 1 AND userId = :userId AND syncState != 'SYNCED')) AND syncState != 'FAILED'",
    )
    suspend fun pendingUpload(userId: String): List<RecordEntity>

    @Query("SELECT id FROM records WHERE uploaded = 1 AND dirtySections = '[]' AND userId != :userId")
    suspend fun cleanRosterIds(userId: String): List<String>

    @Query("DELETE FROM records WHERE id IN (:ids)")
    suspend fun deleteAll(ids: List<String>)

    @Query("UPDATE records SET transcription = :transcription WHERE id = :id AND transcription IS NULL")
    suspend fun setTranscriptionIfEmpty(id: String, transcription: String)

    /** Leer y mezclar bajo la misma transacción evita perder ediciones durante la descarga. */
    @Transaction
    suspend fun replaceRoster(
        ids: List<String>,
        userId: String,
        merge: (Map<String, RecordEntity>) -> List<RecordEntity>,
    ) {
        val locals = ids.chunked(500).flatMap { getAll(it) }.associateBy { it.id }
        val incoming = ids.toSet()
        val stale = cleanRosterIds(userId).filter { it !in incoming }
        stale.chunked(500).forEach { deleteAll(it) }
        upsertAll(merge(locals))
    }
}
