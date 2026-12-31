package pe.fpc.campanas.feature.registration

import androidx.compose.runtime.Immutable
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.feature.registration.form.FormChoices

data class RegistrationArgs(
    val activityId: String,
    val recordId: String?,
    val documentType: String?,
    val document: String?,
)

/**
 * Preguntas del registro, una por tarjeta (propuesta en Lienzo, pantallas 01 a 10b). Las que no
 * aplican no aparecen: el número sin documento, el acompañante que firma si es mayor, el seguro
 * en campañas de sensibilización y los datos de contacto según cómo se la contacta.
 */
enum class Step {
    DOC_TYPE, DOC_NUMBER, NAME, SEX, AGE, GUARDIAN_NAME, GUARDIAN_RELATION, INSURANCE,
    CONTACT, PHONE, COMPANION_NAME, COMPANION_RELATION, COMPANION_PHONE,
}

/** Cómo se contacta a la persona para avisarle resultados o citas. */
enum class ContactMode { SELF, COMPANION, HEALTH_CENTER }

/** Tipo de documento elegido; [NONE] = no tiene documento. */
enum class DocChoice { DNI, CE, CPP, NONE }

/** La misma persona ya registrada (búsqueda por documento, FL-03). */
@Immutable
data class MatchUi(
    val recordId: String,
    val name: String,
    /** «Día 1 · Huancané» */
    val where: String,
    val sameActivity: Boolean,
)

/** «Ficha guardada» (pantalla 12): qué sigue con la persona. */
@Immutable
data class SavedUi(
    val recordId: String,
    val name: String,
    val firstName: String,
    val requiresConsent: Boolean,
    val consent: ConsentStatus,
    val surveyQuestions: Int,
    val surveyAnswered: Boolean,
    /** «Mama · Cuello uterino»; `null` si la actividad no tamiza. */
    val screening: String?,
    val examsDone: Boolean,
)

@Immutable
data class RegistrationState(
    val loading: Boolean = true,
    /** La actividad ya no está en el teléfono (campaña despublicada). */
    val missingActivity: Boolean = false,
    /** Su acceso a la campaña no está abierto (ventana o periodo): no puede registrar. */
    val accessClosed: Boolean = false,
    /** Corrige los datos de una ficha ya guardada (desde su resumen). */
    val editing: Boolean = false,
    val campaignName: String = "",
    val activityLabel: String = "",
    /** Centro de salud de la actividad: se comunica con quien no tiene celular. */
    val healthCenter: String = "",
    val awareness: Boolean = false,
    val steps: ImmutableList<Step> = persistentListOf(Step.DOC_TYPE),
    val index: Int = 0,
    val summary: Boolean = false,
    /** Se entró a una pregunta desde el resumen: al confirmar se vuelve allí. */
    val fromSummary: Boolean = false,
    val docChoice: DocChoice? = null,
    val contact: ContactMode? = null,
    val choices: FormChoices = FormChoices(),
    val minor: Boolean = false,
    val matches: ImmutableList<MatchUi> = persistentListOf(),
    /** Error de la pregunta actual. */
    val error: String? = null,
    /** Cambia con cada error para repetir el temblor de la tarjeta. */
    val errorTick: Int = 0,
    val saving: Boolean = false,
    val saved: SavedUi? = null,
) {
    val step: Step get() = steps.getOrElse(index) { steps.last() }
    val blockingMatch: MatchUi? get() = matches.firstOrNull { it.sameActivity }
}

sealed interface RegistrationAction {
    data class OnDocChoice(val choice: DocChoice) : RegistrationAction
    data class OnSex(val sex: pe.fpc.campanas.core.model.Sex) : RegistrationAction
    data class OnInsurance(val insurance: pe.fpc.campanas.core.model.Insurance) : RegistrationAction
    data class OnGuardianRelation(val relation: String) : RegistrationAction
    data class OnContact(val mode: ContactMode) : RegistrationAction
    data class OnCompanionRelation(val relation: String) : RegistrationAction
    data object OnNext : RegistrationAction
    data object OnPrevious : RegistrationAction
    data object OnFinish : RegistrationAction
    data class OnEdit(val step: Step) : RegistrationAction
    data object OnSummaryBack : RegistrationAction
    data object OnSave : RegistrationAction
    data class OnUseMatch(val recordId: String) : RegistrationAction
    data class OnOpenMatch(val recordId: String) : RegistrationAction
    data object OnClose : RegistrationAction

    // Ficha guardada
    data class OnOpenSection(val section: RecordSection) : RegistrationAction
    data object OnViewRecord : RegistrationAction
    data object OnRegisterAnother : RegistrationAction
}

sealed interface RegistrationEvent {
    data object Exit : RegistrationEvent
    data class OpenRecord(val recordId: String) : RegistrationEvent
    data class RegisterAnother(val activityId: String) : RegistrationEvent
    data class OpenSection(val recordId: String, val section: RecordSection) : RegistrationEvent
}
