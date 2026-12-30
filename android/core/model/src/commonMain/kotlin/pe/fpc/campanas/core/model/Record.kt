package pe.fpc.campanas.core.model

import kotlin.time.Instant

enum class Sex { FEMALE, MALE }

enum class Insurance { SIS, ESSALUD, OTHER }

/** Resultado de una prueba. Una prueba sin resultado está *pendiente* (no está en el mapa). */
enum class ScreeningResult { NEGATIVE, SUSPECTED, POSITIVE }

val ScreeningResult.isFinding: Boolean get() = this == ScreeningResult.SUSPECTED || this == ScreeningResult.POSITIVE

enum class ConsentStatus { PENDING, SIGNED, REFUSED }

enum class SignerRole { SELF, GUARDIAN }

enum class SyncState { PENDING, SYNCED, FAILED }

enum class RecordStatus { DRAFT, SAVED }

/** Tipo de documento. DNI tiene 8 dígitos; CE y CPP, 9. */
enum class DocumentType(val length: Int) { DNI(8), CE(9), CPP(9) }

fun DocumentType.isValid(number: String): Boolean = number.length == length && number.all { it.isDigit() }

/** El documento es opcional (acuerdo 16/12): vacío vale; escrito, debe estar completo. */
fun DocumentType.isValidOrBlank(number: String): Boolean = number.isEmpty() || isValid(number)

/** Dónde nació la ficha. Las de la web también se ven y se editan en la app. */
enum class RecordOrigin { APP, WEB, IMPORT }

/** Quién cargó un resultado: el promotor en campo o la sede (lo que envía el médico). */
enum class ResultOrigin { FIELD, HQ }

/**
 * Unidad de edición, envío y conflicto de una ficha (06 - Cambios de contrato, CM-04). Se
 * corrige solo la sección que hace falta, en cualquier momento.
 */
enum class RecordSection(val wire: String) {
    DOCUMENT("document"),
    IDENTITY("identity"),
    CONTACT("contact"),
    COMPANION("companion"),
    CONSENT("consent"),
    EXAMS("exams"),
    SURVEY("survey"),
    OBSERVATION("observation"),

    /** Puntaje del test grupal impreso, pre y post. No es un paso del registro. */
    GROUP_TEST("groupTest"),
    ;

    companion object {
        fun fromWire(value: String): RecordSection? = entries.firstOrNull { it.wire == value }
    }
}

/** Etapa de un hallazgo en SEPA, tal como la ve el promotor en Seguimiento. */
enum class FindingStage { IN_REVIEW, SENT, CONTACTED, ACTIVE, NOT_ENROLLED }

/** Una prueba sospechosa o positiva y su avance en SEPA. */
data class Finding(
    val examId: String,
    val result: ScreeningResult,
    val stage: FindingStage,
    val stageAt: Instant?,
    val contactAttempts: Int,
    val closureReason: String?,
) {
    /** SEPA intentó y no pudo hablar con la persona: el celular puede estar mal. */
    val unreachable: Boolean
        get() = closureReason == "UNREACHABLE" || closureReason == "INVALID_DATA" ||
            (contactAttempts > 0 && stage == FindingStage.SENT)
}

data class Consent(
    val status: ConsentStatus = ConsentStatus.PENDING,
    val signerName: String = "",
    val signerRole: SignerRole = SignerRole.SELF,
    val templateId: String? = null,
    val templateVersion: String? = null,
    /** Ruta local de la firma (PNG). Solo existe en el teléfono que la tomó. */
    val signaturePath: String? = null,
    val decidedAt: Instant? = null,
)

data class GroupTest(val pre: Int?, val post: Int?) {
    val isEmpty: Boolean get() = pre == null && post == null
}

data class AudioNote(val path: String, val durationMs: Long, val uploaded: Boolean = false)

/**
 * Ficha de un participante en una actividad. Puede venir del teléfono (registro propio) o del
 * padrón que baja del servidor (registros de otros promotores o de la web).
 */
data class BeneficiaryRecord(
    val id: String,
    /** Quién la registró (id). En el padrón puede ser otro promotor. */
    val userId: String,
    val workdayId: String,
    val campaignId: String,
    val activityId: String?,
    val form: Form,
    val status: RecordStatus,
    val documentType: DocumentType,
    val dni: String,
    val fullName: String,
    val sex: Sex?,
    val age: Int?,
    val weightKg: Double?,
    val heightCm: Int?,
    val guardianName: String?,
    val guardianRelationship: String?,
    val phone: String,
    val extraContactName: String?,
    val extraPhone: String?,
    /** Relación del contacto secundario (Familiar, Enfermera, Personal de salud…). */
    val extraContactRelation: String? = null,
    val insurance: Insurance?,
    val testTaken: Boolean?,
    val priorSymptoms: String?,
    val observationText: String?,
    val audio: AudioNote?,
    val transcription: String?,
    val examsTaken: List<String>,
    /** Resultado por prueba; las pruebas tomadas sin entrada están pendientes. */
    val examResults: Map<String, ScreeningResult>,
    val examResultOrigins: Map<String, ResultOrigin> = emptyMap(),
    val medicalIndication: String?,
    val followUp: Boolean,
    val surveyAnswers: Map<String, List<String>>,
    /** Preguntas que le tocaron en el sorteo; vacío = todas las de la encuesta. */
    val surveyQuestionIds: List<String> = emptyList(),
    /** Test grupal impreso: puntaje pre y post (0 al máximo de la campaña). */
    val groupTest: GroupTest? = null,
    val consent: Consent,
    val createdAt: Instant,
    val updatedAt: Instant,
    val syncState: SyncState,
    val origin: RecordOrigin = RecordOrigin.APP,
    val registeredByName: String? = null,
    val updatedByName: String? = null,
    /** Versión de cada sección que conoce el teléfono (base para editar sin pisar a otros). */
    val sectionVersions: Map<RecordSection, Int> = emptyMap(),
    /** Secciones editadas en el teléfono que faltan enviar. */
    val dirtySections: Set<RecordSection> = emptySet(),
    /** El servidor ya tiene la ficha: las ediciones van por sección. */
    val uploaded: Boolean = false,
    /** Secciones que el servidor no deja editar, con el motivo. */
    val locks: Map<RecordSection, String> = emptyMap(),
    val findings: List<Finding> = emptyList(),
    /** Lo que el servidor dice que falta para derivar a SEPA. */
    val missingForSepa: List<String> = emptyList(),
    /** Código del último error al enviar (p. ej. `DUPLICATE_DOCUMENT`). */
    val syncError: String? = null,
    /** Sección en conflicto: otra persona la cambió mientras se editaba aquí. */
    val conflict: SectionConflict? = null,
) {
    /** Resultado más grave de sus pruebas. */
    val screeningResult: ScreeningResult?
        get() = when {
            ScreeningResult.POSITIVE in examResults.values -> ScreeningResult.POSITIVE
            ScreeningResult.SUSPECTED in examResults.values -> ScreeningResult.SUSPECTED
            examResults.isNotEmpty() -> ScreeningResult.NEGATIVE
            else -> null
        }

    val hasFinding: Boolean get() = examResults.values.any { it.isFinding }

    /** Pruebas tomadas sin resultado todavía. */
    val pendingResults: List<String> get() = examsTaken.filter { it !in examResults }

    /** Menor de 18 o ficha infantil: firma y responde el acompañante (decisión del 14/12). */
    val isMinor: Boolean get() = form == Form.CHILD || (age != null && age < 18)

    val hasDocument: Boolean get() = dni.isNotBlank()

    /** «DNI 12345678», o `null` si se registró sin documento. */
    val documentLabel: String? get() = if (hasDocument) "${documentType.name} $dni" else null

    /** Tiene acompañante (obligatorio en menores, opcional en adultos). */
    val hasCompanion: Boolean get() = !guardianName.isNullOrBlank()

    val refused: Boolean get() = consent.status == ConsentStatus.REFUSED && status == RecordStatus.SAVED

    /** Hay algo del teléfono que el servidor todavía no tiene. */
    val hasLocalChanges: Boolean
        get() = status == RecordStatus.SAVED && (!uploaded || dirtySections.isNotEmpty() || syncState != SyncState.SYNCED)
}

/** Lo que el servidor tiene en una sección que también se editó aquí. */
data class SectionConflict(
    val section: RecordSection,
    val serverVersion: Int,
    val byName: String?,
    val serverSummary: String,
)

/** Dato que falta para que la ficha esté completa. No bloquea guardar (FM-38). */
enum class MissingItem { DOCUMENT, NAME, SEX, AGE, PHONE, INSURANCE, COMPANION, CONSENT, RESULTS, SURVEY }

/**
 * Lo que le falta a la ficha según su actividad. El nombre es el único mínimo para guardar
 * (el documento y el celular son opcionales); el resto se completa después, en cualquier
 * orden, sin rehacer el registro.
 */
fun BeneficiaryRecord.missing(activity: Activity?, surveyQuestionIds: List<String>): List<MissingItem> = buildList {
    if (refused) return@buildList
    if (!hasDocument) add(MissingItem.DOCUMENT)
    if (fullName.isBlank()) add(MissingItem.NAME)
    if (sex == null) add(MissingItem.SEX)
    if (form != Form.CHILD && age == null) add(MissingItem.AGE)
    if (!hasContact) add(MissingItem.PHONE)
    if (form != Form.AWARENESS && insurance == null) add(MissingItem.INSURANCE)
    if (isMinor && guardianName.isNullOrBlank()) add(MissingItem.COMPANION)
    val needsConsent = activity?.requiresConsent ?: (form != Form.AWARENESS)
    if (needsConsent && consent.status == ConsentStatus.PENDING) add(MissingItem.CONSENT)
    if (activity?.acceptsResults == true && pendingResults.isNotEmpty()) add(MissingItem.RESULTS)
    if (surveyQuestionIds.any { surveyAnswers[it].isNullOrEmpty() }) add(MissingItem.SURVEY)
}

/**
 * Relación del contacto cuando no hay celular propio ni acompañante con uno: el centro de salud
 * de la campaña se comunica con la persona (se guarda como contacto secundario sin celular).
 */
const val HEALTH_CENTER_RELATION = "Centro de salud"

/** Se la contacta por el centro de salud de la campaña. */
val BeneficiaryRecord.contactByHealthCenter: Boolean
    get() = extraContactRelation == HEALTH_CENTER_RELATION && !isValidPhone(phone)

/** Tiene a quién llamar: su celular, el de un acompañante o el centro de salud. */
val BeneficiaryRecord.hasContact: Boolean
    get() = isValidPhone(phone) || isValidPhone(extraPhone) || contactByHealthCenter

private val PhoneRegex = Regex("^9\\d{8}$")

/** Celular peruano: 9 dígitos que empiezan con 9 (D25). */
fun isValidPhone(value: String?): Boolean = value != null && PhoneRegex.matches(value)

/** "987 654 321": agrupado para leerlo en voz alta (FM-33). */
fun groupPhone(value: String): String = value.chunked(3).joinToString(" ")

/** Plantilla versionada del consentimiento (D13). Marcadores: {nombre} {dni} {tutor} {menor}. */
data class ConsentTemplate(
    val id: String,
    val version: String,
    val role: SignerRole,
    val legalText: String,
    val plainText: String,
)

fun ConsentTemplate.fill(name: String, dni: String, guardian: String): Pair<String, String> {
    fun String.apply() = replace("{nombre}", name).replace("{dni}", dni)
        .replace("{tutor}", guardian).replace("{menor}", name)
    return legalText.apply() to plainText.apply()
}

/** Quién firma según la persona: el acompañante si es menor. */
fun BeneficiaryRecord.signerRole(): SignerRole = if (isMinor) SignerRole.GUARDIAN else SignerRole.SELF

/** Normaliza para buscar sin tildes ni mayúsculas. */
fun searchKey(value: String): String = buildString(value.length) {
    for (c in value.lowercase()) {
        append(
            when (c) {
                'á', 'à', 'ä' -> 'a'
                'é', 'è', 'ë' -> 'e'
                'í', 'ì', 'ï' -> 'i'
                'ó', 'ò', 'ö' -> 'o'
                'ú', 'ù', 'ü' -> 'u'
                'ñ' -> 'n'
                else -> c
            },
        )
    }
}
