package pe.fpc.campanas.core.data.remote

import kotlinx.serialization.Serializable
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result

// Contrato del backend (shared/mobile-dtos.ts): GET [ApiRoutes.SYNC_PULL].

@Serializable
data class CampaignDto(
    val id: String,
    val name: String,
    val type: String,
    /** ADULT | CHILD | AWARENESS */
    val form: String,
    val costCenter: CostCenterDto,
    val region: String,
    val province: String,
    val district: String,
    val populatedCenter: String? = null,
    /** SCREENING | AWARENESS */
    val interventions: List<String>,
    val screenings: Map<String, List<String>> = emptyMap(),
    val freeTextScreenings: Map<String, String> = emptyMap(),
    val surveyIds: List<String> = emptyList(),
    // v2: la app de noviembre no los conocía (el backend los agrega sin romperla).
    val startDate: String? = null,
    val endDate: String? = null,
    val activities: List<ActivityDto> = emptyList(),
    /** Ventana de acceso del usuario a esta campaña. */
    val access: AccessWindowDto? = null,
    /** Encuesta individual del generador; `null` = la campaña no tiene. */
    val individualSurvey: IndividualSurveyDto? = null,
    /** Test grupal impreso: la app solo pide el puntaje pre y post. */
    val groupTest: GroupTestDto? = null,
    /** Código de acceso de la campaña: solo llega a coordinador y administrador. */
    val accessCode: String? = null,
)

@Serializable
data class AccessWindowDto(val validFrom: String? = null, val validUntil: String? = null)

@Serializable
data class GroupTestDto(val maxScore: Int)

@Serializable
data class SurveyOptionDto(val id: String, val text: String, val value: Int = 0, val correct: Boolean = false)

@Serializable
data class SurveyQuestionV2Dto(
    val id: String,
    /** YES_NO | SINGLE | MULTIPLE | CORRECT */
    val type: String,
    val text: String,
    val points: Int = 0,
    val options: List<SurveyOptionDto>,
)

@Serializable
data class IndividualSurveyDto(
    val id: String,
    val name: String,
    val questionsToApply: Int = 0,
    val questions: List<SurveyQuestionV2Dto>,
)

@Serializable
data class HealthFacilityDto(val id: String, val name: String, val district: String = "")

/** Día y lugar de una campaña (shared/mobile-dtos.ts, `ActivityDto`). */
@Serializable
data class ActivityDto(
    val id: String,
    val day: Int,
    val name: String,
    val startDate: String,
    val endDate: String,
    val region: String = "",
    val province: String = "",
    val district: String = "",
    val populatedCenter: String? = null,
    val healthFacility: HealthFacilityDto? = null,
    val interventions: List<String> = emptyList(),
    val screenings: Map<String, List<String>> = emptyMap(),
    val surveyIds: List<String> = emptyList(),
    val registersParticipants: Boolean = true,
    val requiresConsent: Boolean = false,
    val acceptsResults: Boolean = false,
)

@Serializable
data class CostCenterDto(val code: String, val name: String)

@Serializable
data class ExamDto(val id: String, val name: String)

@Serializable
data class CancerTypeDto(val id: String, val name: String, val color: String? = null, val exams: List<ExamDto>)

@Serializable
data class QuestionDto(
    val id: String,
    val text: String,
    /** SINGLE | MULTIPLE */
    val type: String,
    val options: List<String>,
)

@Serializable
data class SurveyDto(val id: String, val name: String, val questions: List<QuestionDto>)

@Serializable
data class ConsentTemplateDto(
    val id: String,
    val version: String,
    /** SELF | GUARDIAN */
    val type: String,
    val legalText: String,
    val plainText: String,
)

/** Estado de un registro propio que confirma el backend. */
@Serializable
data class RecordStatusDto(
    val clientId: String,
    /** SENT | ENROLLED | REJECTED, o `null` si solo trae la transcripción. */
    val sepaStatus: String? = null,
    val transcription: String? = null,
)

@Serializable
data class SyncResponseDto(
    val serverTime: String,
    val campaigns: List<CampaignDto>,
    val cancerTypes: List<CancerTypeDto>,
    val surveys: List<SurveyDto>,
    val consentTemplates: List<ConsentTemplateDto> = emptyList(),
    val recordStatuses: List<RecordStatusDto> = emptyList(),
)

interface SyncRemoteDataSource {
    suspend fun pull(since: String?): Result<SyncResponseDto, DataError.Network>
}
