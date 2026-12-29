package pe.fpc.campanas.core.database.entity

import androidx.room.Entity
import androidx.room.PrimaryKey
import kotlinx.serialization.Serializable

@Entity(tableName = "campaigns")
data class CampaignEntity(
    @PrimaryKey val id: String,
    val name: String,
    val type: String,
    val form: String,
    val costCenterCode: String,
    val costCenterName: String,
    val region: String,
    val province: String,
    val district: String,
    val populatedCenter: String?,
    val interventions: List<String>,
    val screenings: Map<String, List<String>>,
    val freeTextScreenings: Map<String, String>,
    val surveyIds: List<String>,
    /** Orden en que llegó del backend. */
    val position: Int,
    /** `YYYY-MM-DD` (v3). */
    val startDate: String?,
    val endDate: String?,
    val activities: List<ActivityColumn>,
    // v4: ventana de acceso (ISO-8601) y test grupal.
    val accessFrom: String? = null,
    val accessUntil: String? = null,
    val groupTestMax: Int? = null,
    // v5: código para compartir (solo coordinador y administrador lo reciben).
    val accessCode: String? = null,
)

/** Día y lugar de una campaña (v3), guardado como JSON dentro de la campaña. */
@Serializable
data class ActivityColumn(
    val id: String,
    val day: Int,
    val name: String,
    val startDate: String,
    val endDate: String,
    val region: String,
    val province: String,
    val district: String,
    val populatedCenter: String? = null,
    val healthFacility: String? = null,
    val interventions: List<String>,
    val screenings: Map<String, List<String>>,
    val surveyIds: List<String>,
    val registersParticipants: Boolean,
    val requiresConsent: Boolean,
    val acceptsResults: Boolean,
)

@Serializable
data class ExamColumn(val id: String, val name: String)

@Entity(tableName = "cancer_types")
data class CancerTypeEntity(
    @PrimaryKey val id: String,
    val name: String,
    val colorHex: String?,
    val exams: List<ExamColumn>,
    val position: Int,
)

@Serializable
data class QuestionColumn(
    val id: String,
    val text: String,
    val type: String,
    /** Textos de las opciones (encuestas anteriores al generador). */
    val options: List<String>,
    /** v4: opciones con id y puntaje. Vacío en las encuestas anteriores. */
    val choices: List<OptionColumn> = emptyList(),
    val points: Int = 0,
)

@Serializable
data class OptionColumn(val id: String, val text: String, val value: Int = 0, val correct: Boolean = false)

@Entity(tableName = "surveys")
data class SurveyEntity(
    @PrimaryKey val id: String,
    val name: String,
    val questions: List<QuestionColumn>,
    /** v4: cuántas preguntas se sortean; 0 = todas. */
    val questionsToApply: Int = 0,
)

@Entity(tableName = "workdays")
data class WorkdayEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val openedAtMillis: Long,
    val closedAtMillis: Long?,
    /** PENDING | SYNCED | FAILED */
    val syncState: String,
)
