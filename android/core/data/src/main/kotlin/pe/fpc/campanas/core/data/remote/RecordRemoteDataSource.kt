package pe.fpc.campanas.core.data.remote

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Error
import pe.fpc.campanas.core.common.Result

// Contrato del backend (shared/mobile-dtos.ts). Rutas en [ApiRoutes]; todas las escrituras
// son idempotentes por clientId. Firma y audio responden 404 RECORD_NOT_FOUND si el registro
// no subió antes, por eso siempre van después de putRecord.

@Serializable
data class WorkdayDto(val clientId: String, val openedAt: String, val closedAt: String? = null, val deviceId: String)

/** Alta completa de una ficha (la firma y el audio suben aparte). */
@Serializable
data class RecordDto(
    val clientId: String,
    val workdayId: String,
    val campaignId: String,
    val form: String,
    val fullName: String,
    val dni: String,
    val sex: String?,
    val age: Int?,
    val weightKg: Double?,
    val heightCm: Int?,
    val guardianName: String?,
    val phone: String,
    val extraContactName: String?,
    /** Relación del contacto secundario con la persona (Familiar, Enfermera…). */
    val extraContactRelation: String? = null,
    val extraPhone: String?,
    val insurance: String?,
    val testTaken: Boolean?,
    val priorSymptoms: String?,
    val observationText: String?,
    val appliesSepa: Boolean,
    val followUp: Boolean,
    val examsTaken: List<String>,
    val medicalIndication: String?,
    val screeningResult: String?,
    val surveyAnswers: Map<String, List<String>>,
    val consentStatus: String,
    val consentSignerName: String?,
    val consentSignerRole: String?,
    val consentTemplateId: String?,
    val consentTemplateVersion: String?,
    val consentDecidedAt: String?,
    val createdAt: String,
    val updatedAt: String,
    // v2
    val activityId: String?,
    val documentType: String,
    val guardianRelationship: String?,
    /** Resultado por prueba; `null` = pendiente. */
    val examResults: Map<String, String?>,
    /** Preguntas que le tocaron en el sorteo de la encuesta. */
    val surveyQuestionIds: List<String> = emptyList(),
    val groupTest: GroupTestScoreDto? = null,
)

/** Puntaje del test grupal impreso; `null` = todavía no se ingresó. */
@Serializable
data class GroupTestScoreDto(val pre: Int? = null, val post: Int? = null)

@Serializable
data class FindingDto(
    val examId: String,
    val result: String,
    /** IN_REVIEW | SENT | CONTACTED | ACTIVE | NOT_ENROLLED */
    val stage: String,
    val stageAt: String? = null,
    val contactAttempts: Int = 0,
    val closureReason: String? = null,
)

/** Fila del padrón (GET /participants). Sin firma ni audio. */
@Serializable
data class ParticipantDto(
    val clientId: String,
    val campaignId: String,
    val activityId: String? = null,
    val form: String,
    val documentType: String = "DNI",
    val dni: String,
    val fullName: String,
    val phone: String = "",
    val sex: String? = null,
    val age: Int? = null,
    val weightKg: Double? = null,
    val heightCm: Int? = null,
    val insurance: String? = null,
    val guardianName: String? = null,
    val guardianRelationship: String? = null,
    val extraContactName: String? = null,
    val extraContactRelation: String? = null,
    val extraPhone: String? = null,
    val testTaken: Boolean? = null,
    val examsTaken: List<String> = emptyList(),
    val examResults: Map<String, String> = emptyMap(),
    val examResultOrigins: Map<String, String> = emptyMap(),
    val surveyAnswers: Map<String, List<String>> = emptyMap(),
    val surveyQuestionIds: List<String> = emptyList(),
    val groupTest: GroupTestScoreDto? = null,
    val observationText: String? = null,
    val transcription: String? = null,
    val consentStatus: String = "PENDING",
    val consentSignerName: String? = null,
    val consentSignerRole: String? = null,
    val consentDecidedAt: String? = null,
    /** APP_MOVIL | WEB_MANUAL | IMPORTACION_EXCEL */
    val origin: String = "APP_MOVIL",
    val registeredBy: String? = null,
    val registeredById: String? = null,
    val updatedBy: String? = null,
    val createdAt: String,
    val updatedAt: String,
    val sectionVersions: Map<String, Int> = emptyMap(),
    val locks: Map<String, String> = emptyMap(),
    val findings: List<FindingDto> = emptyList(),
    val missingForSepa: List<String> = emptyList(),
)

@Serializable
data class ParticipantsResponseDto(val serverTime: String, val participants: List<ParticipantDto>)

@Serializable
data class RecordPatchDto(val section: String, val baseVersion: Int, val values: JsonObject)

@Serializable
data class RecordPatchConflictDto(val error: String, val section: String, val current: ParticipantDto)

/** Resultado de editar una sección en el servidor. */
sealed interface PatchError : Error {
    /** Otra persona cambió la misma sección: [current] es lo vigente. */
    data class Conflict(val current: ParticipantDto) : PatchError

    /** El servidor no acepta el cambio (valor inválido, bloqueado): [code] dice por qué. */
    data class Rejected(val code: String?) : PatchError

    data class Network(val error: DataError.Network) : PatchError
}

/** El servidor rechazó el alta con un código de negocio (no es un problema de red). */
data class RecordRejected(val code: String?)

interface RecordRemoteDataSource {
    suspend fun putWorkday(workday: WorkdayDto): EmptyResult<DataError.Network>

    /** Alta completa. `Success(null)` = aceptada; `Success(RecordRejected)` = el servidor la rechazó (no se reintenta sola). */
    suspend fun putRecord(record: RecordDto): Result<RecordRejected?, DataError.Network>
    suspend fun putSignature(clientId: String, png: ByteArray): EmptyResult<DataError.Network>
    suspend fun putAudio(clientId: String, audio: ByteArray, durationMs: Long): EmptyResult<DataError.Network>

    /** Edición de una sola sección (CM-04). */
    suspend fun patchSection(clientId: String, patch: RecordPatchDto): Result<ParticipantDto, PatchError>

    /** Padrón de las campañas publicadas (CM-03). */
    suspend fun participants(): Result<ParticipantsResponseDto, DataError.Network>
}
