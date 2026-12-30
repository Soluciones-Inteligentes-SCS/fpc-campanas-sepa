package pe.fpc.campanas.feature.registration.form

import pe.fpc.campanas.core.model.isFinding

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.ImmutableMap
import kotlinx.collections.immutable.ImmutableSet
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.persistentMapOf
import kotlinx.collections.immutable.persistentSetOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.collections.immutable.toImmutableMap
import kotlinx.collections.immutable.toImmutableSet
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import pe.fpc.campanas.core.model.Activity
import pe.fpc.campanas.core.model.AudioNote
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.CancerType
import pe.fpc.campanas.core.model.Consent
import pe.fpc.campanas.core.model.ConsentTemplate
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.Form
import pe.fpc.campanas.core.model.Insurance
import pe.fpc.campanas.core.model.GroupTest
import pe.fpc.campanas.core.model.Question
import pe.fpc.campanas.core.model.scoreOf
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.ScreeningResult
import pe.fpc.campanas.core.model.Sex
import pe.fpc.campanas.core.model.SignerRole
import pe.fpc.campanas.core.model.Survey
import pe.fpc.campanas.core.model.fill
import pe.fpc.campanas.core.model.isValidOrBlank
import pe.fpc.campanas.core.model.isValidPhone

/** Campos de texto de la ficha. Viven en el ViewModel para no perder el cursor. */
class FormFields {
    val document = TextFieldState()
    val fullName = TextFieldState()
    val age = TextFieldState()
    val phone = TextFieldState()
    val guardianName = TextFieldState()
    val extraContactName = TextFieldState()
    val extraPhone = TextFieldState()
    val weight = TextFieldState()
    val height = TextFieldState()
    val observation = TextFieldState()
    val transcription = TextFieldState()
    /** Test grupal impreso: puntaje antes y después de la charla. */
    val groupPre = TextFieldState()
    val groupPost = TextFieldState()
    /** Indicación del personal de salud tras las pruebas. */
    val indication = TextFieldState()

    internal val all = listOf(
        document, fullName, age, phone, guardianName, extraContactName, extraPhone, weight, height, observation, transcription,
        groupPre, groupPost, indication,
    )
}

/** Lo que se elige con botones (no texto). */
@Immutable
data class FormChoices(
    val documentType: DocumentType = DocumentType.DNI,
    val sex: Sex? = null,
    val insurance: Insurance? = null,
    val relationship: String? = null,
    /** Relación del contacto secundario con la persona. */
    val contactRelation: String? = null,
    val exams: ImmutableSet<String> = persistentSetOf(),
    /** Solo las pruebas con resultado; las demás quedan pendientes. */
    val results: ImmutableMap<String, ScreeningResult> = persistentMapOf(),
    val testTaken: Boolean? = null,
    /** La sede la llamará para continuar (se marca solo si hay hallazgo). */
    val followUp: Boolean = false,
    val answers: ImmutableMap<String, ImmutableList<String>> = persistentMapOf(),
    /** Preguntas que le tocaron en el sorteo (vacío = todas). */
    val surveyQuestionIds: ImmutableList<String> = persistentListOf(),
    val consent: Consent = Consent(),
    val audio: AudioNote? = null,
    val showExtraContact: Boolean = false,
    /** Un adulto también puede venir con acompañante (en menores siempre se muestra). */
    val showCompanion: Boolean = false,
    val showBody: Boolean = false,
)

sealed interface FormAction {
    data class SetDocumentType(val type: DocumentType) : FormAction
    data class SetSex(val sex: Sex) : FormAction
    data class SetInsurance(val insurance: Insurance) : FormAction
    data class SetRelationship(val relationship: String) : FormAction
    data class SetContactRelation(val relation: String) : FormAction
    data object ToggleCompanion : FormAction
    data object ToggleExtraContact : FormAction
    data object ToggleBody : FormAction
    data class ToggleExam(val examId: String) : FormAction
    /** `null` = pendiente. */
    data class SetResult(val examId: String, val result: ScreeningResult?) : FormAction
    data class Answer(val questionId: String, val option: String, val multiple: Boolean) : FormAction
}

/** Prueba de la actividad, con su tipo de cáncer. */
@Immutable
data class ExamUi(val id: String, val name: String, val typeName: String, val typeColorArgb: Long?)

/** Respuesta posible: se guarda [id]; [value] son sus puntos (0 si la encuesta no puntúa). */
@Immutable
data class OptionUi(val id: String, val text: String, val value: Int)

@Immutable
data class QuestionUi(
    val id: String,
    val text: String,
    val multiple: Boolean,
    val options: ImmutableList<OptionUi>,
    val question: Question,
)

@Immutable
data class ConsentTextUi(
    val templateId: String,
    val version: String,
    val legal: String,
    val plain: String,
)

/** Lo que define la actividad para la ficha: pruebas, preguntas y consentimiento. */
@Immutable
data class FormContext(
    val form: Form = Form.ADULT,
    val exams: ImmutableList<ExamUi> = persistentListOf(),
    val questions: ImmutableList<QuestionUi> = persistentListOf(),
    val requiresConsent: Boolean = false,
    val acceptsResults: Boolean = false,
    /** Pruebas en texto libre de la campaña (no se marcan; se informan). */
    val freeTextExams: String? = null,
    /** La encuesta suma puntos: se muestra el puntaje mientras se responde. */
    val scored: Boolean = false,
    /** Preguntas del banco (antes del sorteo). */
    val bankSize: Int = 0,
    /** Máximo del test grupal impreso; `null` = la campaña no tiene. */
    val groupTestMax: Int? = null,
) {
    val hasExams: Boolean get() = exams.isNotEmpty()
    val questionIds: List<String> get() = questions.map { it.id }

    /** Puntaje con lo marcado hasta ahora, sobre el máximo de sus preguntas. */
    fun score(answers: Map<String, List<String>>): Pair<Int, Int> = scoreOf(questions.map { it.question }, answers)
}

/** Encuestas de la actividad. */
fun activitySurveys(activity: Activity?, surveys: List<Survey>): List<Survey> =
    surveys.filter { activity != null && it.id in activity.surveyIds }

/** Sorteo de preguntas para un participante nuevo (todas si la encuesta no sortea). */
fun drawQuestions(activity: Activity?, surveys: List<Survey>): List<String> =
    activitySurveys(activity, surveys).flatMap { it.draw() }

fun formContext(
    form: Form,
    activity: Activity?,
    freeText: Map<String, String>,
    cancerTypes: List<CancerType>,
    surveys: List<Survey>,
    /** Preguntas que le tocaron; vacío = todas. */
    drawn: List<String> = emptyList(),
    groupTestMax: Int? = null,
): FormContext {
    val types = cancerTypes.associateBy { it.id }
    val exams = activity?.screenings.orEmpty().flatMap { (typeId, examIds) ->
        val type = types[typeId]
        examIds.map { examId ->
            ExamUi(
                id = examId,
                name = type?.exams?.firstOrNull { it.id == examId }?.name ?: examId,
                typeName = type?.name ?: typeId,
                typeColorArgb = type?.colorHex?.removePrefix("#")?.takeIf { it.length == 6 }?.toLongOrNull(16)?.let { 0xFF000000 or it },
            )
        }
    }.distinctBy { it.id }
    val own = activitySurveys(activity, surveys)
    val bank = own.flatMap { it.questions }
    val questions = bank.filter { drawn.isEmpty() || it.id in drawn }.map { q ->
        QuestionUi(
            id = q.id,
            text = q.text,
            multiple = q.multiple,
            options = q.options.map { OptionUi(it.id, it.text, it.value) }.toImmutableList(),
            question = q,
        )
    }
    return FormContext(
        form = form,
        exams = exams.toImmutableList(),
        questions = questions.toImmutableList(),
        requiresConsent = activity?.requiresConsent ?: (form != Form.AWARENESS),
        acceptsResults = activity?.acceptsResults ?: false,
        freeTextExams = freeText.values.filter { it.isNotBlank() }.joinToString(" · ").ifBlank { null }
            ?.takeIf { activity?.hasScreening == true },
        scored = own.any { it.hasScore },
        bankSize = bank.size,
        groupTestMax = groupTestMax,
    )
}

/** Texto del consentimiento para quien firma, con nombre y documento ya puestos. */
fun consentText(
    templates: List<ConsentTemplate>,
    role: SignerRole,
    name: String,
    document: String,
    guardian: String,
): ConsentTextUi? {
    val template = templates.firstOrNull { it.role == role } ?: return null
    val (legal, plain) = template.fill(name, document, guardian)
    return ConsentTextUi(template.id, template.version, legal, plain)
}

/** Parentescos más comunes del acompañante de un menor. Se guarda el texto. */
val Relationships = persistentListOf("Madre", "Padre", "Abuela o abuelo", "Tía o tío", "Hermana o hermano", "Otro")

/** Parentescos más comunes del acompañante de un adulto. */
val AdultRelationships = persistentListOf(
    "Pareja", "Hija o hijo", "Madre o padre", "Hermana o hermano", "Otro familiar", "Amiga o amigo", "Otro",
)

/** Relación del contacto secundario (las mismas opciones que la web). */
val ContactRelations = persistentListOf("Familiar", "Enfermera", "Personal de salud", "Cuidador / Vecino", "Otro")

/**
 * Estado editable de una ficha, compartido por el registro y la corrección por sección.
 * Convierte de y hacia [BeneficiaryRecord] una sección a la vez.
 */
class RecordForm {
    val fields = FormFields()

    private val _choices = MutableStateFlow(FormChoices())
    val choices: StateFlow<FormChoices> = _choices.asStateFlow()

    /** Cambia con cualquier texto (para saber si algo cambió). */
    val textChanges: Flow<List<String>> = snapshotFlow { fields.all.map { it.text.toString() } }

    fun load(record: BeneficiaryRecord) {
        with(fields) {
            document.setTextAndPlaceCursorAtEnd(record.dni)
            fullName.setTextAndPlaceCursorAtEnd(record.fullName)
            age.setTextAndPlaceCursorAtEnd(record.age?.toString().orEmpty())
            phone.setTextAndPlaceCursorAtEnd(record.phone)
            guardianName.setTextAndPlaceCursorAtEnd(record.guardianName.orEmpty())
            extraContactName.setTextAndPlaceCursorAtEnd(record.extraContactName.orEmpty())
            extraPhone.setTextAndPlaceCursorAtEnd(record.extraPhone.orEmpty())
            weight.setTextAndPlaceCursorAtEnd(record.weightKg?.let(::formatWeight).orEmpty())
            height.setTextAndPlaceCursorAtEnd(record.heightCm?.toString().orEmpty())
            observation.setTextAndPlaceCursorAtEnd(record.observationText.orEmpty())
            transcription.setTextAndPlaceCursorAtEnd(record.transcription.orEmpty())
            groupPre.setTextAndPlaceCursorAtEnd(record.groupTest?.pre?.toString().orEmpty())
            groupPost.setTextAndPlaceCursorAtEnd(record.groupTest?.post?.toString().orEmpty())
            indication.setTextAndPlaceCursorAtEnd(record.medicalIndication.orEmpty())
        }
        _choices.value = FormChoices(
            documentType = record.documentType,
            sex = record.sex,
            insurance = record.insurance,
            relationship = record.guardianRelationship,
            contactRelation = record.extraContactRelation,
            exams = record.examsTaken.toImmutableSet(),
            results = record.examResults.toImmutableMap(),
            testTaken = record.testTaken,
            followUp = record.followUp,
            answers = record.surveyAnswers.mapValues { it.value.toImmutableList() }.toImmutableMap(),
            surveyQuestionIds = record.surveyQuestionIds.toImmutableList(),
            consent = record.consent,
            audio = record.audio,
            showExtraContact = record.extraContactName != null || record.extraPhone != null || record.extraContactRelation != null,
            showCompanion = record.guardianName != null || record.guardianRelationship != null,
            showBody = record.weightKg != null || record.heightCm != null,
        )
    }

    /** Copia los datos de la misma persona registrada en otra actividad (FL-03). */
    fun prefillPerson(from: BeneficiaryRecord) {
        val current = _choices.value
        load(
            from.copy(
                examsTaken = emptyList(), examResults = emptyMap(), surveyAnswers = emptyMap(), observationText = null,
                transcription = null, audio = null, consent = Consent(), testTaken = null, groupTest = null,
            ),
        )
        // El sorteo es de esta ficha, no de la otra actividad.
        _choices.value = _choices.value.copy(documentType = current.documentType, surveyQuestionIds = current.surveyQuestionIds)
    }

    fun update(transform: (FormChoices) -> FormChoices) = _choices.update(transform)

    fun onAction(action: FormAction) {
        when (action) {
            is FormAction.SetDocumentType -> _choices.update { it.copy(documentType = action.type) }.also {
                val max = action.type.length
                val digits = fields.document.text.toString()
                if (digits.length > max) fields.document.setTextAndPlaceCursorAtEnd(digits.take(max))
            }
            is FormAction.SetSex -> _choices.update { it.copy(sex = action.sex) }
            is FormAction.SetInsurance -> _choices.update { it.copy(insurance = action.insurance) }
            is FormAction.SetRelationship -> _choices.update { it.copy(relationship = action.relationship) }
            is FormAction.SetContactRelation -> _choices.update {
                it.copy(contactRelation = action.relation.takeUnless { r -> r == it.contactRelation })
            }
            FormAction.ToggleCompanion -> {
                val hide = _choices.value.showCompanion
                // Quitar el acompañante borra lo escrito: no se guarda a medias.
                if (hide) fields.guardianName.setTextAndPlaceCursorAtEnd("")
                _choices.update { it.copy(showCompanion = !hide, relationship = if (hide) null else it.relationship) }
            }
            FormAction.ToggleExtraContact -> _choices.update { it.copy(showExtraContact = !it.showExtraContact) }
            FormAction.ToggleBody -> _choices.update { it.copy(showBody = !it.showBody) }
            is FormAction.ToggleExam -> _choices.update {
                val on = action.examId in it.exams
                it.copy(
                    exams = (if (on) it.exams - action.examId else it.exams + action.examId).toImmutableSet(),
                    results = (if (on) it.results - action.examId else it.results).toImmutableMap(),
                    testTaken = if (!on) true else it.testTaken,
                )
            }
            is FormAction.SetResult -> _choices.update {
                val results = if (action.result == null) it.results - action.examId else it.results + (action.examId to action.result)
                it.copy(results = results.toImmutableMap())
            }
            is FormAction.Answer -> _choices.update {
                val current = it.answers[action.questionId].orEmpty()
                val next = when {
                    !action.multiple -> listOf(action.option)
                    action.option in current -> current - action.option
                    else -> current + action.option
                }
                val answers = if (next.isEmpty()) it.answers - action.questionId else it.answers + (action.questionId to next.toImmutableList())
                it.copy(answers = answers.toImmutableMap())
            }
        }
    }

    // ------------------------------------------------------------ lectura y validación

    val document: String get() = fields.document.text.toString()
    val fullName: String get() = fields.fullName.text.toString().trim().replace(Regex("\\s+"), " ")
    val phone: String get() = fields.phone.text.toString()
    val age: Int? get() = fields.age.text.toString().toIntOrNull()

    /** Vacío vale (el documento es opcional); escrito, debe tener todos sus dígitos. */
    fun documentValid(): Boolean = _choices.value.documentType.isValidOrBlank(document)

    /** Mal escrito (no vacío): un vacío no bloquea, queda «Falta». */
    fun phoneInvalid(): Boolean = phone.isNotEmpty() && !isValidPhone(phone)

    fun extraPhoneInvalid(): Boolean = fields.extraPhone.text.isNotEmpty() && !isValidPhone(fields.extraPhone.text.toString())

    fun ageInvalid(): Boolean {
        val text = fields.age.text
        return text.isNotEmpty() && (text.toString().toIntOrNull()?.let { it > 120 } ?: true)
    }

    private fun groupScore(state: TextFieldState): Int? = state.text.toString().toIntOrNull()

    /** Puntaje fuera de 0..[max] (vacío está bien: aún no se ingresó). */
    fun groupScoreInvalid(state: TextFieldState, max: Int): Boolean {
        val text = state.text.toString()
        return text.isNotEmpty() && (text.toIntOrNull()?.let { it !in 0..max } ?: true)
    }

    fun isMinor(form: Form): Boolean = form == Form.CHILD || (age?.let { it < 18 } ?: false)

    // ------------------------------------------------------------ hacia el modelo

    fun applyAll(base: BeneficiaryRecord): BeneficiaryRecord = RecordSection.entries.fold(base) { r, s -> apply(r, s) }

    /** Lleva a [base] solo los datos de [section]. */
    fun apply(base: BeneficiaryRecord, section: RecordSection): BeneficiaryRecord {
        val c = _choices.value
        val f = fields
        return when (section) {
            RecordSection.DOCUMENT -> base.copy(documentType = c.documentType, dni = document)
            RecordSection.IDENTITY -> base.copy(
                fullName = fullName,
                sex = c.sex,
                age = age,
                insurance = c.insurance.takeIf { base.form != Form.AWARENESS },
                weightKg = f.weight.text.toString().toDoubleOrNull(),
                heightCm = f.height.text.toString().toIntOrNull(),
            )
            RecordSection.CONTACT -> base.copy(
                phone = phone,
                extraContactName = f.extraContactName.text.toString().trim().ifBlank { null },
                extraContactRelation = c.contactRelation,
                extraPhone = f.extraPhone.text.toString().ifBlank { null },
            )
            RecordSection.COMPANION -> {
                val name = f.guardianName.text.toString().trim().ifBlank { null }
                // Sin nombre, un adulto queda sin acompañante (no guarda el parentesco suelto).
                base.copy(guardianName = name, guardianRelationship = c.relationship.takeIf { name != null || base.isMinor })
            }
            RecordSection.CONSENT -> base.copy(consent = c.consent)
            RecordSection.EXAMS -> base.copy(
                examsTaken = c.exams.toList(),
                examResults = c.results.filterKeys { it in c.exams },
                testTaken = if (c.exams.isNotEmpty()) true else c.testTaken,
                medicalIndication = f.indication.text.toString().trim().ifBlank { null },
                followUp = c.followUp || c.results.filterKeys { it in c.exams }.values.any { it.isFinding },
            )
            RecordSection.SURVEY -> base.copy(
                surveyAnswers = c.answers.mapValues { it.value.toList() },
                surveyQuestionIds = c.surveyQuestionIds.ifEmpty { base.surveyQuestionIds },
            )
            RecordSection.GROUP_TEST -> {
                val test = GroupTest(groupScore(f.groupPre), groupScore(f.groupPost))
                base.copy(groupTest = test.takeUnless { it.isEmpty })
            }
            RecordSection.OBSERVATION -> base.copy(
                observationText = f.observation.text.toString().trim().ifBlank { null },
                audio = c.audio,
                transcription = f.transcription.text.toString().trim().ifBlank { null },
            )
        }
    }
}

private fun formatWeight(kg: Double): String =
    if (kg % 1.0 == 0.0) kg.toInt().toString() else kg.toString()
