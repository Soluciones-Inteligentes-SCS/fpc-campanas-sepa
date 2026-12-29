package pe.fpc.campanas.feature.registration

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.ImageBitmap
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.feature.registration.form.AudioUi
import pe.fpc.campanas.feature.registration.form.ConsentTextUi
import pe.fpc.campanas.feature.registration.form.FormChoices
import pe.fpc.campanas.feature.registration.form.FormContext
import pe.fpc.campanas.feature.registration.form.FormAction

data class RegistrationArgs(
    val activityId: String,
    val recordId: String?,
    val documentType: String?,
    val document: String?,
)

/** Pasos del registro (M-50 a M-55). Los que no aplican a la actividad no aparecen. */
enum class RegStep { DOCUMENT, PERSON, CONSENT, EXAMS, SURVEY, REVIEW }

enum class RegSheet { PHONE_READBACK, NO_TESTS, REFUSE }

/** La misma persona ya registrada (búsqueda por documento, FL-03). */
@Immutable
data class MatchUi(
    val recordId: String,
    val name: String,
    /** «Día 1 · Huancané · 13/12» */
    val where: String,
    val sameActivity: Boolean,
)

@Immutable
sealed interface RegOutcome {
    data class Saved(val recordId: String, val name: String, val hasFinding: Boolean) : RegOutcome
    data class Closed(val name: String) : RegOutcome
}

@Immutable
data class RegistrationState(
    val loading: Boolean = true,
    /** La actividad ya no está en el teléfono (campaña despublicada). */
    val missingActivity: Boolean = false,
    /** Su acceso a la campaña no está abierto (ventana o periodo): no puede registrar. */
    val accessClosed: Boolean = false,
    val campaignName: String = "",
    val activityLabel: String = "",
    val context: FormContext = FormContext(),
    val steps: ImmutableList<RegStep> = persistentListOf(RegStep.DOCUMENT),
    val step: RegStep = RegStep.DOCUMENT,
    val questionIndex: Int = 0,
    val choices: FormChoices = FormChoices(),
    val minor: Boolean = false,
    val matches: ImmutableList<MatchUi> = persistentListOf(),
    val documentError: Boolean = false,
    val nameError: Boolean = false,
    val ageError: Boolean = false,
    val phoneError: Boolean = false,
    val extraPhoneError: Boolean = false,
    val companionError: Boolean = false,
    val signatureError: Boolean = false,
    val showLegal: Boolean = false,
    val consentText: ConsentTextUi? = null,
    /** Nombre de quien firma y a quién se entrega el teléfono. */
    val signerName: String = "",
    val sheet: RegSheet? = null,
    /** «987 654 321» para leer en voz alta (FM-33). */
    val phoneReadback: String = "",
    val missing: ImmutableList<MissingItem> = persistentListOf(),
    /** Se llegó a este paso desde Revisar: Continuar vuelve allí. */
    val returnToReview: Boolean = false,
    val audio: AudioUi = AudioUi(),
    val saving: Boolean = false,
    val outcome: RegOutcome? = null,
) {
    val stepNumber: Int get() = steps.indexOf(step) + 1
    val stepCount: Int get() = steps.size
    val blockingMatch: MatchUi? get() = matches.firstOrNull { it.sameActivity }
}

sealed interface RegistrationAction {
    data class Form(val action: FormAction) : RegistrationAction
    data object OnContinue : RegistrationAction
    data object OnBack : RegistrationAction
    data class OnUseMatch(val recordId: String) : RegistrationAction
    data class OnOpenMatch(val recordId: String) : RegistrationAction
    data object OnConfirmPhone : RegistrationAction
    data object OnFixPhone : RegistrationAction
    data object OnNoTests : RegistrationAction
    data object OnDismissSheet : RegistrationAction
    data class OnSign(val signature: ImageBitmap?) : RegistrationAction
    data object OnRefuse : RegistrationAction
    data object OnConfirmRefuse : RegistrationAction
    data object OnToggleLegal : RegistrationAction
    data class OnAnswer(val option: String) : RegistrationAction
    data object OnSkipQuestion : RegistrationAction
    data class OnJumpTo(val item: MissingItem) : RegistrationAction
    data class OnEditStep(val step: RegStep) : RegistrationAction
    data object OnRecordClick : RegistrationAction
    data class OnPermissionResult(val granted: Boolean) : RegistrationAction
    data object OnPlayAudio : RegistrationAction
    data object OnDeleteAudio : RegistrationAction
    data object OnSave : RegistrationAction

    /** Guarda al participante ya, con lo que tenga; lo demás se completa desde su ficha. */
    data object OnSaveNow : RegistrationAction
    data object OnRegisterAnother : RegistrationAction
    data object OnViewRecord : RegistrationAction
    data object OnGoToday : RegistrationAction
}

sealed interface RegistrationEvent {
    data object Exit : RegistrationEvent
    data class OpenRecord(val recordId: String) : RegistrationEvent
    data class RegisterAnother(val activityId: String) : RegistrationEvent
    data object RequestMicPermission : RegistrationEvent
}
