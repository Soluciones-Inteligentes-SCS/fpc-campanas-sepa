package pe.fpc.campanas.core.model

import kotlin.time.Instant

/** Ficha de registro que usa una campaña. */
enum class Form { ADULT, CHILD, AWARENESS }

enum class Intervention { SCREENING, AWARENESS }

data class CostCenter(val code: String, val name: String)

data class Territory(
    val region: String,
    val province: String,
    val district: String,
    val populatedCenter: String?,
)

data class Campaign(
    /** Código, p. ej. `CAM-026`. */
    val id: String,
    val name: String,
    /** Tipo administrativo: "Campaña de salud", "Sensibilización y Charlas", "Caravanas". */
    val type: String,
    val form: Form,
    val costCenter: CostCenter,
    val territory: Territory,
    val interventions: Set<Intervention>,
    /** Exámenes por tipo de cáncer. */
    val screenings: Map<String, List<String>>,
    /** Exámenes en texto libre por tipo de cáncer (no están en el catálogo). */
    val freeTextScreenings: Map<String, String>,
    val surveyIds: List<String>,
    /** `YYYY-MM-DD`; `null` si el backend aún no lo envía. */
    val startDate: String? = null,
    val endDate: String? = null,
    /** Días y lugares. Una campaña sin actividades en el backend llega con una sola. */
    val activities: List<Activity> = emptyList(),
    /**
     * Ventana de acceso del usuario a esta campaña (ISO-8601). `null` = sin límite por ese
     * lado. La app la aplica sin señal con la hora confiable.
     */
    val accessFrom: Instant? = null,
    val accessUntil: Instant? = null,
    /** Puntaje máximo del test grupal impreso (pre y post); `null` = la campaña no tiene. */
    val groupTestMax: Int? = null,
    /** Código de acceso para compartir con el equipo. Solo lo ve coordinador o administrador. */
    val accessCode: String? = null,
) {
    /** Se puede registrar en esta campaña en [now]. */
    fun isOpenAt(now: Instant): Boolean =
        (accessFrom == null || now >= accessFrom) && (accessUntil == null || now <= accessUntil)

    val hasScreening: Boolean get() = Intervention.SCREENING in interventions

    /** Campaña solo de encuestas: sensibilización sin tamizaje. */
    val isSurveyOnly: Boolean get() = !hasScreening && (form == Form.AWARENESS || surveyIds.isNotEmpty())

    /** Tipos de cáncer que tamiza la campaña (catálogo o texto libre no vacío). */
    val cancerTypeIds: Set<String>
        get() = screenings.keys + freeTextScreenings.filterValues { it.isNotBlank() }.keys
}

data class Exam(val id: String, val name: String)

data class CancerType(
    val id: String,
    val name: String,
    /** Color del gráfico en `#RRGGBB`; `null` usa el de respaldo de la app. */
    val colorHex: String?,
    val exams: List<Exam>,
)

/** Tipos del generador de encuestas. Las encuestas anteriores solo tienen SINGLE y MULTIPLE. */
enum class QuestionType { SINGLE, MULTIPLE, YES_NO, CORRECT }

/**
 * Respuesta posible. Se guarda su [id] en la ficha; en las encuestas anteriores al generador
 * el id es el mismo texto. [value]: puntos de 1 a 3 (0 sin puntaje).
 */
data class QuestionOption(val id: String, val text: String, val value: Int = 0, val correct: Boolean = false)

data class Question(
    val id: String,
    val text: String,
    val type: QuestionType,
    val options: List<QuestionOption>,
    /** Solo CORRECT: puntos al acertar. */
    val points: Int = 0,
) {
    val multiple: Boolean get() = type == QuestionType.MULTIPLE

    /** Puntos de lo marcado (ids o, en fichas antiguas, textos). */
    fun score(marked: List<String>): Int {
        val chosen = marked.mapNotNull { m -> options.firstOrNull { it.id == m } ?: options.firstOrNull { it.text == m } }
        if (chosen.isEmpty()) return 0
        return when (type) {
            QuestionType.CORRECT -> if (chosen.first().correct) points else 0
            QuestionType.MULTIPLE -> chosen.distinct().sumOf { it.value }
            else -> chosen.first().value
        }
    }

    val maxScore: Int
        get() = when (type) {
            QuestionType.CORRECT -> points
            QuestionType.MULTIPLE -> options.sumOf { it.value }
            else -> options.maxOfOrNull { it.value } ?: 0
        }
}

data class Survey(
    val id: String,
    val name: String,
    val questions: List<Question>,
    /** Cuántas preguntas del banco se aplican a cada participante; 0 = todas. */
    val questionsToApply: Int = 0,
) {
    val hasScore: Boolean get() = questions.any { it.maxScore > 0 }

    /** Preguntas que le tocan a un participante nuevo: todas, o un sorteo de [questionsToApply]. */
    fun draw(random: kotlin.random.Random = kotlin.random.Random): List<String> {
        val ids = questions.map { it.id }
        if (questionsToApply <= 0 || questionsToApply >= ids.size) return ids
        val chosen = ids.shuffled(random).take(questionsToApply).toSet()
        // Se conserva el orden del banco.
        return ids.filter { it in chosen }
    }
}

/** Puntaje de una ficha en [questions], contando solo las que tiene en [answers]. */
fun scoreOf(questions: List<Question>, answers: Map<String, List<String>>): Pair<Int, Int> =
    questions.sumOf { it.score(answers[it.id].orEmpty()) } to questions.sumOf { it.maxScore }

/** Cuenta de campañas por tipo de cáncer, en el orden del catálogo. */
fun cancerTypeUsage(campaigns: List<Campaign>, catalog: List<CancerType>): List<Pair<CancerType, Int>> =
    catalog.mapNotNull { type ->
        val count = campaigns.count { type.id in it.cancerTypeIds }
        if (count > 0) type to count else null
    }

/**
 * Día y lugar de una campaña. Define qué se registra: pruebas, encuestas, si pide firma y si
 * admite resultados en campo (lo configura la sede en la web).
 */
data class Activity(
    val id: String,
    val campaignId: String,
    val day: Int,
    val name: String,
    /** `YYYY-MM-DD`: se comparan como texto. */
    val startDate: String,
    val endDate: String,
    val territory: Territory,
    val healthFacility: String?,
    val interventions: Set<Intervention>,
    /** Pruebas por tipo de cáncer. Vacío = sin paso Pruebas. */
    val screenings: Map<String, List<String>>,
    val surveyIds: List<String>,
    val registersParticipants: Boolean,
    val requiresConsent: Boolean,
    val acceptsResults: Boolean,
) {
    val hasScreening: Boolean get() = screenings.values.any { it.isNotEmpty() }
    val examIds: List<String> get() = screenings.values.flatten().distinct()

    fun isOn(date: String): Boolean = date in startDate..endDate

    /** Lugar en una línea: centro poblado o distrito. */
    val place: String get() = territory.populatedCenter?.takeIf { it.isNotBlank() } ?: territory.district
}

/** Actividad elegida para registrar, con su campaña. */
data class WorkContext(val campaign: Campaign, val activity: Activity)

/** Actividades con registro cuyas fechas incluyen [date], en orden de campaña y día. */
fun List<Campaign>.activitiesOn(date: String): List<WorkContext> =
    flatMap { c -> c.activities.filter { it.registersParticipants && it.isOn(date) }.map { WorkContext(c, it) } }

/** Actividades con registro dentro de [fromDate]..[toDate], para elegir otra fecha. */
fun List<Campaign>.activitiesBetween(fromDate: String, toDate: String): List<WorkContext> =
    flatMap { c ->
        c.activities.filter { it.registersParticipants && it.endDate >= fromDate && it.startDate <= toDate }
            .map { WorkContext(c, it) }
    }.sortedBy { it.activity.startDate }

fun List<Campaign>.findActivity(activityId: String?): WorkContext? {
    if (activityId == null) return null
    for (c in this) c.activities.firstOrNull { it.id == activityId }?.let { return WorkContext(c, it) }
    return null
}
