package pe.fpc.campanas.feature.registration.edit

import pe.fpc.campanas.core.data.time.TrustedClock
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.graphics.ImageBitmap
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Consent
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SignerRole
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.feature.registration.SignatureEncoder
import pe.fpc.campanas.feature.registration.form.AudioUi
import pe.fpc.campanas.feature.registration.form.ConsentTextUi
import pe.fpc.campanas.feature.registration.form.ExamUi
import pe.fpc.campanas.feature.registration.form.FormAction
import pe.fpc.campanas.feature.registration.form.FormChoices
import pe.fpc.campanas.feature.registration.form.FormContext
import pe.fpc.campanas.feature.registration.form.ObservationAudio
import pe.fpc.campanas.feature.registration.form.RecordForm
import pe.fpc.campanas.feature.registration.form.consentText
import pe.fpc.campanas.feature.registration.form.formContext
import kotlin.time.Clock

data class SectionEditArgs(val recordId: String, val section: RecordSection)

enum class EditSheet { DISCARD, REFUSE }

@Immutable
data class SectionEditState(
    val loading: Boolean = true,
    val notFound: Boolean = false,
    val section: RecordSection = RecordSection.IDENTITY,
    val name: String = "",
    val context: FormContext = FormContext(),
    val choices: FormChoices = FormChoices(),
    val minor: Boolean = false,
    val changed: Boolean = false,
    val saving: Boolean = false,
    /** El servidor no deja cambiar esta sección. */
    val lockedReason: String? = null,
    val documentError: Boolean = false,
    val duplicate: Boolean = false,
    val nameError: Boolean = false,
    val ageError: Boolean = false,
    val phoneError: Boolean = false,
    val extraPhoneError: Boolean = false,
    val companionError: Boolean = false,
    val groupPreError: Boolean = false,
    val groupPostError: Boolean = false,
    val signatureError: Boolean = false,
    val showLegal: Boolean = false,
    val consentText: ConsentTextUi? = null,
    val signerName: String = "",
    val audio: AudioUi = AudioUi(),
    val sheet: EditSheet? = null,
)

sealed interface SectionEditAction {
    data class Form(val action: FormAction) : SectionEditAction
    data object OnSave : SectionEditAction
    data object OnCancel : SectionEditAction
    data object OnConfirmDiscard : SectionEditAction
    data object OnDismissSheet : SectionEditAction
    data class OnSign(val signature: ImageBitmap?) : SectionEditAction
    data object OnRefuse : SectionEditAction
    data object OnConfirmRefuse : SectionEditAction
    data object OnToggleLegal : SectionEditAction
    data object OnRecordClick : SectionEditAction
    data class OnPermissionResult(val granted: Boolean) : SectionEditAction
    data object OnPlayAudio : SectionEditAction
    data object OnDeleteAudio : SectionEditAction
}

sealed interface SectionEditEvent {
    data object Close : SectionEditEvent
    data object Saved : SectionEditEvent
    data object RequestMicPermission : SectionEditEvent
}

/**
 * Corregir una sola sección de una ficha guardada (M-32, FL-05). Se guarda en el teléfono al
 * instante y se envía sola esa sección. No hay jornada ni estado que lo impida: solo las
 * reglas del servidor ([SectionEditState.lockedReason]).
 */
class SectionEditViewModel(
    private val args: SectionEditArgs,
    private val campaignRepository: CampaignRepository,
    private val recordRepository: RecordRepository,
    private val syncRepository: SyncRepository,
    private val audio: ObservationAudio,
    private val signatureEncoder: SignatureEncoder,
    private val clock: Clock = TrustedClock,
) : ViewModel() {

    val form = RecordForm()

    private val _state = MutableStateFlow(SectionEditState(section = args.section))
    val state = _state.asStateFlow()

    private val _events = Channel<SectionEditEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    private var original: BeneficiaryRecord? = null

    init {
        viewModelScope.launch { load() }
        audio.state.onEach { a -> _state.update { it.copy(audio = a) } }.launchIn(viewModelScope)
    }

    private suspend fun load() {
        val record = recordRepository.get(args.recordId)?.takeIf { it.status == RecordStatus.SAVED }
        if (record == null) {
            _state.update { it.copy(loading = false, notFound = true) }
            return
        }
        original = record
        form.load(record)
        val campaigns = campaignRepository.campaigns.first()
        val ctx = campaigns.findActivity(record.activityId)
        var context = formContext(
            form = record.form,
            activity = ctx?.activity,
            freeText = ctx?.campaign?.freeTextScreenings.orEmpty(),
            cancerTypes = campaignRepository.cancerTypes.first(),
            surveys = campaignRepository.surveys.first(),
            drawn = record.surveyQuestionIds,
            groupTestMax = ctx?.campaign?.groupTestMax,
        )
        // Pruebas que la ficha ya tiene aunque no estén en la actividad (las cargó la sede).
        val extra = record.examsTaken.filter { id -> context.exams.none { it.id == id } }
            .map { ExamUi(it, it, "", null) }
        if (extra.isNotEmpty()) context = context.copy(exams = (context.exams + extra).toImmutableList())
        if (record.examResults.isNotEmpty()) context = context.copy(acceptsResults = true)

        val minor = record.isMinor
        val guardian = record.guardianName.orEmpty()
        val templates = campaignRepository.consentTemplates.first()
        _state.update {
            it.copy(
                loading = false,
                name = record.fullName,
                context = context,
                minor = minor,
                lockedReason = record.locks[args.section],
                signerName = if (minor) guardian else record.fullName,
                consentText = consentText(
                    templates,
                    if (minor) SignerRole.GUARDIAN else SignerRole.SELF,
                    record.fullName,
                    record.dni,
                    guardian,
                ),
            )
        }
        combine(form.choices, form.textChanges, snapshotFlow { form.fields.age.text.toString() }) { choices, _, _ -> choices }
            .onEach { choices ->
                val base = original ?: return@onEach
                _state.update {
                    it.copy(
                        choices = choices,
                        changed = form.apply(base, args.section) != base,
                        minor = form.isMinor(base.form),
                    )
                }
            }
            .launchIn(viewModelScope)
    }

    fun onAction(action: SectionEditAction) {
        when (action) {
            is SectionEditAction.Form -> {
                form.onAction(action.action)
                _state.update { it.copy(documentError = false, duplicate = false) }
            }
            SectionEditAction.OnSave -> save()
            SectionEditAction.OnCancel -> if (_state.value.changed) {
                _state.update { it.copy(sheet = EditSheet.DISCARD) }
            } else {
                close()
            }
            SectionEditAction.OnConfirmDiscard -> close()
            SectionEditAction.OnDismissSheet -> _state.update { it.copy(sheet = null) }
            is SectionEditAction.OnSign -> sign(action.signature)
            SectionEditAction.OnRefuse -> _state.update { it.copy(sheet = EditSheet.REFUSE) }
            SectionEditAction.OnConfirmRefuse -> {
                _state.update { it.copy(sheet = null) }
                val s = _state.value
                form.update {
                    it.copy(
                        consent = Consent(
                            status = ConsentStatus.REFUSED,
                            signerName = s.signerName,
                            signerRole = if (s.minor) SignerRole.GUARDIAN else SignerRole.SELF,
                            templateId = s.consentText?.templateId,
                            templateVersion = s.consentText?.version,
                            decidedAt = clock.now(),
                        ),
                    )
                }
                persist()
            }
            SectionEditAction.OnToggleLegal -> _state.update { it.copy(showLegal = !it.showLegal) }
            SectionEditAction.OnRecordClick -> if (_state.value.audio.recording) {
                audio.stop()?.let { note -> form.update { it.copy(audio = note) } }
            } else {
                viewModelScope.launch { _events.send(SectionEditEvent.RequestMicPermission) }
            }
            is SectionEditAction.OnPermissionResult -> if (action.granted) {
                audio.start(args.recordId) {
                    audio.stop()?.let { note -> form.update { it.copy(audio = note) } }
                }
            }
            SectionEditAction.OnPlayAudio -> form.choices.value.audio?.let(audio::play)
            SectionEditAction.OnDeleteAudio -> form.update { it.copy(audio = null) }
        }
    }

    private fun close() {
        audio.release()
        audio.discardCreated(keep = original?.audio?.path)
        _state.update { it.copy(sheet = null) }
        viewModelScope.launch { _events.send(SectionEditEvent.Close) }
    }

    private fun save() {
        val base = original ?: return
        val s = _state.value
        if (s.saving || !s.changed || s.lockedReason != null) return
        val errors = when (args.section) {
            RecordSection.DOCUMENT -> s.copy(documentError = !form.documentValid())
            RecordSection.IDENTITY -> s.copy(nameError = form.fullName.isBlank(), ageError = form.ageInvalid())
            RecordSection.CONTACT -> s.copy(phoneError = form.phoneInvalid(), extraPhoneError = form.extraPhoneInvalid())
            RecordSection.COMPANION -> s.copy(companionError = base.isMinor && form.fields.guardianName.text.isBlank())
            RecordSection.GROUP_TEST -> {
                val max = s.context.groupTestMax ?: DEFAULT_GROUP_MAX
                s.copy(
                    groupPreError = form.groupScoreInvalid(form.fields.groupPre, max),
                    groupPostError = form.groupScoreInvalid(form.fields.groupPost, max),
                )
            }
            else -> s
        }
        _state.value = errors
        if (errors.documentError || errors.nameError || errors.ageError || errors.phoneError ||
            errors.extraPhoneError || errors.companionError || errors.groupPreError || errors.groupPostError
        ) {
            return
        }
        viewModelScope.launch {
            if (args.section == RecordSection.DOCUMENT && form.document.isNotBlank()) {
                val choices = form.choices.value
                // El servidor no acepta dos fichas con el mismo documento en la misma actividad.
                val duplicate = recordRepository.findByDocument(choices.documentType, form.document)
                    .any { it.id != base.id && it.status == RecordStatus.SAVED && it.activityId == base.activityId }
                if (duplicate) {
                    _state.update { it.copy(duplicate = true) }
                    return@launch
                }
            }
            persist()
        }
    }

    private fun persist() {
        val base = original ?: return
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            audio.release()
            val saved = recordRepository.saveSection(base.id, args.section) { form.apply(it, args.section) }
            audio.discardCreated(keep = saved?.audio?.path)
            // La firma anterior deja de valer si se firmó de nuevo.
            val oldSignature = base.consent.signaturePath
            if (args.section == RecordSection.CONSENT && oldSignature != null && oldSignature != saved?.consent?.signaturePath) {
                recordRepository.deleteFile(oldSignature)
            }
            syncRepository.requestPush()
            _state.update { it.copy(saving = false) }
            _events.send(SectionEditEvent.Saved)
        }
    }

    private fun sign(signature: ImageBitmap?) {
        val base = original ?: return
        if (signature == null) {
            _state.update { it.copy(signatureError = true) }
            return
        }
        viewModelScope.launch {
            val path = recordRepository.storeSignature(base.id, signatureEncoder.encode(signature))
            val s = _state.value
            form.update {
                it.copy(
                    consent = Consent(
                        status = ConsentStatus.SIGNED,
                        signerName = s.signerName,
                        signerRole = if (s.minor) SignerRole.GUARDIAN else SignerRole.SELF,
                        templateId = s.consentText?.templateId,
                        templateVersion = s.consentText?.version,
                        signaturePath = path,
                        decidedAt = clock.now(),
                    ),
                )
            }
            persist()
        }
    }

    override fun onCleared() {
        audio.release()
        super.onCleared()
    }
}

/** Máximo del test grupal si la campaña aún no lo trae. */
internal const val DEFAULT_GROUP_MAX = 20
