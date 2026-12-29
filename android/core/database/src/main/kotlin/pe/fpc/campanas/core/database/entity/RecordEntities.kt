package pe.fpc.campanas.core.database.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import kotlinx.serialization.Serializable

@Entity(
    tableName = "records",
    indices = [Index("userId"), Index("workdayId"), Index(value = ["campaignId", "dni"])],
)
data class RecordEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val workdayId: String,
    val campaignId: String,
    val form: String,
    /** DRAFT | SAVED */
    val status: String,
    val fullName: String,
    val dni: String,
    val sex: String?,
    val age: Int?,
    val weightKg: Double?,
    val heightCm: Int?,
    val guardianName: String?,
    val phone: String,
    val extraContactName: String?,
    val extraPhone: String?,
    val insurance: String?,
    val testTaken: Boolean?,
    val priorSymptoms: String?,
    val observationText: String?,
    val audioPath: String?,
    val audioDurationMs: Long?,
    val audioUploaded: Boolean,
    val transcription: String?,
    val appliesSepa: Boolean,
    val followUp: Boolean,
    val examsTaken: List<String>,
    val medicalIndication: String?,
    val screeningResult: String?,
    val surveyAnswers: Map<String, List<String>>,
    val consentStatus: String,
    val consentSignerName: String,
    val consentSignerRole: String,
    val consentTemplateId: String?,
    val consentTemplateVersion: String?,
    val signaturePath: String?,
    val signatureUploaded: Boolean,
    val consentDecidedAtMillis: Long?,
    /** SENT | ENROLLED | REJECTED, o null mientras no se derive. */
    val remoteSepa: String?,
    val createdAtMillis: Long,
    val updatedAtMillis: Long,
    /** PENDING | SYNCED | FAILED */
    val syncState: String,
    // v3: modelo de actividades, resultado por prueba, padrón y edición por sección.
    val activityId: String?,
    /** DNI | CE | CPP */
    val documentType: String,
    val guardianRelationship: String?,
    /** examId → NEGATIVE | SUSPECTED | POSITIVE */
    val examResults: Map<String, String>,
    /** examId → FIELD | HQ */
    val examResultOrigins: Map<String, String>,
    /** APP | WEB | IMPORT */
    val origin: String,
    val registeredByName: String?,
    val updatedByName: String?,
    /** sección → versión que conoce el teléfono */
    val sectionVersions: Map<String, Int>,
    /** Secciones editadas aquí que faltan enviar. */
    val dirtySections: List<String>,
    /** El servidor ya tiene la ficha. */
    val uploaded: Boolean,
    /** sección → motivo del bloqueo */
    val locks: Map<String, String>,
    val findings: List<FindingColumn>,
    val missingForSepa: List<String>,
    val syncError: String?,
    /** JSON de [ConflictColumn] mientras una sección está en conflicto. */
    val conflict: ConflictColumn?,
    // v4: sorteo de la encuesta y test grupal.
    val surveyQuestionIds: List<String> = emptyList(),
    val groupTestPre: Int? = null,
    val groupTestPost: Int? = null,
    // v5: relación del contacto secundario.
    val extraContactRelation: String? = null,
)

@Serializable
data class FindingColumn(
    val examId: String,
    val result: String,
    val stage: String,
    val stageAtMillis: Long? = null,
    val contactAttempts: Int = 0,
    val closureReason: String? = null,
)

/** Lo que el servidor tiene en la sección en conflicto, para elegir cuál queda. */
@Serializable
data class ConflictColumn(
    val section: String,
    val serverVersion: Int,
    val byName: String? = null,
    val serverSummary: String,
    /** Ficha del servidor (JSON de ParticipantDto) para aplicar «usar la otra». */
    val serverJson: String,
)

@Entity(tableName = "consent_templates")
data class ConsentTemplateEntity(
    @PrimaryKey val id: String,
    val version: String,
    /** SELF | GUARDIAN */
    val role: String,
    val legalText: String,
    val plainText: String,
)
