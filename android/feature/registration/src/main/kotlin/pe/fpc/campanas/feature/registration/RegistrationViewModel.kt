package pe.fpc.campanas.feature.registration

import pe.fpc.campanas.core.data.time.TrustedClock
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.graphics.ImageBitmap
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.WorkdayRepository
import pe.fpc.campanas.core.model.Activity
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Campaign
import pe.fpc.campanas.core.model.Consent
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.ConsentTemplate
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.RecordOrigin
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SignerRole
import pe.fpc.campanas.core.model.SyncState
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.groupPhone
import pe.fpc.campanas.core.model.isValidPhone
import pe.fpc.campanas.core.model.missing
import pe.fpc.campanas.feature.registration.form.FormAction
import pe.fpc.campanas.feature.registration.form.ObservationAudio
import pe.fpc.campanas.feature.registration.form.RecordForm
import pe.fpc.campanas.feature.registration.form.consentText
import pe.fpc.campanas.feature.registration.form.drawQuestions
import pe.fpc.campanas.feature.registration.form.formContext
import java.util.UUID
import kotlin.time.Clock

/**
 * Registro de un participante, paso a paso (04 - Flujos, FL-01). Guarda el avance como
 * borrador en cada paso. El nombre es el único mínimo (documento y celular son opcionales):
 * desde «Datos de la persona» se puede guardar al participante y completar después, desde su
 * ficha y en cualquier orden, la firma, las pruebas, la encuesta y lo demás.
 */
@OptIn(kotlinx.coroutines.FlowPreview::class)
class RegistrationViewModel(
    private val args: RegistrationArgs,
    private val campaignRepository: CampaignRepository,
    private val recordRepository: RecordRepository,
    private val workdayRepository: WorkdayRepository,
    private val authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
    private val audio: ObservationAudio,
    private val signatureEncoder: SignatureEncoder,
    private val clock: Clock = TrustedClock,
) : ViewModel() {

    val form = RecordForm()

    private val _state = MutableStateFlow(RegistrationState())
    val state = _state.asStateFlow()

    private val _events = Channel<RegistrationEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    private var base: BeneficiaryRecord? = null
    private var activity: Activity? = null
    private var campaign: Campaign? = null
    private var templates: List<ConsentTemplate> = emptyList()
    private var confirmedPhone: String? = null
    private var autoAdvanced = false
    private var answerJob: Job? = null

    init {
        viewModelScope.launch { load() }
        form.choices.onEach { choices -> _state.update { it.copy(choices = choices) } }.launchIn(viewModelScope)
        audio.state.onEach { a -> _state.update { it.copy(audio = a) } }.launchIn(viewModelScope)
        // Edad: decide si es menor (acompañante y quién firma).
        snapshotFlow { form.fields.age.text.toString() }
            .onEach { _state.update { s -> s.copy(minor = form.isMinor(s.context.form)) } }
            .launchIn(viewModelScope)
        // Búsqueda en el padrón al completar el documento (M-50).
        combine(snapshotFlow { form.document }, form.choices) { number, choices -> choices.documentType to number }
            .distinctUntilChanged()
            .debounce(150)
            .onEach { (type, number) -> lookup(type, number) }
            .launchIn(viewModelScope)
    }

    private suspend fun load() {
        val campaigns = campaignRepository.campaigns.first()
        val context = campaigns.findActivity(args.activityId)
        val user = authRepository.currentUser.first()
        val workday = workdayRepository.today()
        if (context == null || user == null || workday == null) {
            _state.update { it.copy(loading = false, missingActivity = true) }
            return
        }
        // Ventana de acceso a la campaña y vigencia de la sesión, con la hora confiable (sin
        // señal también). Un borrador ya empezado se puede terminar.
        val now0 = clock.now()
        val sessionUntil = authRepository.accessUntil.first()
        val open = context.campaign.isOpenAt(now0) && (sessionUntil == null || now0 <= sessionUntil)
        if (!open && args.recordId == null) {
            _state.update { it.copy(loading = false, accessClosed = true) }
            return
        }
        campaign = context.campaign
        activity = context.activity
        templates = campaignRepository.consentTemplates.first()
        val draft = args.recordId?.let { recordRepository.get(it) }?.takeIf { it.status == RecordStatus.DRAFT }
        val surveys = campaignRepository.surveys.first()
        // Cada participante nuevo recibe su sorteo; un borrador conserva el suyo.
        val drawn = draft?.surveyQuestionIds?.takeIf { it.isNotEmpty() } ?: drawQuestions(context.activity, surveys)
        val formContext = formContext(
            form = context.campaign.form,
            activity = context.activity,
            freeText = context.campaign.freeTextScreenings,
            cancerTypes = campaignRepository.cancerTypes.first(),
            surveys = surveys,
            drawn = drawn,
        )
        val steps = buildList {
            add(RegStep.DOCUMENT)
            add(RegStep.PERSON)
            if (formContext.requiresConsent) add(RegStep.CONSENT)
            if (formContext.hasExams) add(RegStep.EXAMS)
            if (formContext.questions.isNotEmpty()) add(RegStep.SURVEY)
            add(RegStep.REVIEW)
        }.toImmutableList()

        val now = clock.now()
        base = draft ?: BeneficiaryRecord(
            id = UUID.randomUUID().toString(), userId = user.id, workdayId = workday.id,
            campaignId = context.campaign.id, activityId = context.activity.id, form = context.campaign.form,
            status = RecordStatus.DRAFT, documentType = DocumentType.DNI, dni = "", fullName = "", sex = null,
            age = null, weightKg = null, heightCm = null, guardianName = null, guardianRelationship = null,
            phone = "", extraContactName = null, extraPhone = null, insurance = null, testTaken = null,
            priorSymptoms = null, observationText = null, audio = null, transcription = null,
            examsTaken = emptyList(), examResults = emptyMap(), medicalIndication = null, followUp = false,
            surveyAnswers = emptyMap(), consent = Consent(), createdAt = now, updatedAt = now,
            syncState = SyncState.PENDING, origin = RecordOrigin.APP, registeredByName = user.name,
        )
        draft?.let(form::load)
        form.update { it.copy(surveyQuestionIds = drawn.toImmutableList()) }
        // Una sola prueba en la actividad: viene marcada (M-53).
        if (draft == null && formContext.exams.size == 1) form.onAction(FormAction.ToggleExam(formContext.exams.first().id))

        val type = args.documentType?.let { t -> DocumentType.entries.firstOrNull { it.name == t } }
        if (draft == null && args.document != null) {
            form.onAction(FormAction.SetDocumentType(type ?: DocumentType.DNI))
            form.fields.document.setTextAndPlaceCursorAtEnd(args.document)
        }

        val start = when {
            draft != null && draft.fullName.isNotBlank() -> RegStep.REVIEW
            draft != null -> RegStep.PERSON
            args.document != null -> RegStep.PERSON
            else -> RegStep.DOCUMENT
        }
        if (args.document != null && draft == null) {
            // Viene de otra actividad o de una búsqueda: se usan los datos que ya hay.
            val previous = recordRepository.findByDocument(type ?: DocumentType.DNI, args.document)
                .filter { it.status == RecordStatus.SAVED }
                .maxByOrNull { it.updatedAt }
            previous?.let(form::prefillPerson)
        }
        autoAdvanced = start != RegStep.DOCUMENT
        _state.update {
            it.copy(
                loading = false,
                campaignName = context.campaign.name,
                activityLabel = activityLabel(context.activity),
                context = formContext,
                steps = steps,
                step = start,
                minor = form.isMinor(formContext.form),
            )
        }
        if (start == RegStep.REVIEW) refreshReview()
    }

    fun onAction(action: RegistrationAction) {
        when (action) {
            is RegistrationAction.Form -> {
                form.onAction(action.action)
                if (action.action is FormAction.SetDocumentType) _state.update { it.copy(documentError = false) }
            }
            RegistrationAction.OnContinue -> onContinue()
            RegistrationAction.OnBack -> onBack()
            is RegistrationAction.OnUseMatch -> viewModelScope.launch {
                recordRepository.get(action.recordId)?.let(form::prefillPerson)
                _state.update { it.copy(matches = it.matches.filter { m -> m.recordId != action.recordId }.toImmutableList()) }
                goTo(RegStep.PERSON)
            }
            is RegistrationAction.OnOpenMatch -> viewModelScope.launch { _events.send(RegistrationEvent.OpenRecord(action.recordId)) }
            RegistrationAction.OnConfirmPhone -> {
                confirmedPhone = form.phone
                _state.update { it.copy(sheet = null) }
                next()
            }
            RegistrationAction.OnFixPhone -> _state.update { it.copy(sheet = null) }
            RegistrationAction.OnNoTests -> {
                form.update { it.copy(testTaken = false) }
                _state.update { it.copy(sheet = null) }
                next()
            }
            RegistrationAction.OnDismissSheet -> _state.update { it.copy(sheet = null) }
            is RegistrationAction.OnSign -> sign(action.signature)
            RegistrationAction.OnRefuse -> _state.update { it.copy(sheet = RegSheet.REFUSE) }
            RegistrationAction.OnConfirmRefuse -> refuse()
            RegistrationAction.OnToggleLegal -> _state.update { it.copy(showLegal = !it.showLegal) }
            is RegistrationAction.OnAnswer -> answer(action.option)
            RegistrationAction.OnSkipQuestion -> nextQuestion()
            is RegistrationAction.OnJumpTo -> jumpTo(action.item)
            is RegistrationAction.OnEditStep -> {
                _state.update { it.copy(returnToReview = true, questionIndex = 0) }
                goTo(action.step)
            }
            RegistrationAction.OnRecordClick -> onRecordClick()
            is RegistrationAction.OnPermissionResult -> if (action.granted) startRecording()
            RegistrationAction.OnPlayAudio -> form.choices.value.audio?.let(audio::play)
            RegistrationAction.OnDeleteAudio -> form.update { it.copy(audio = null) }
            RegistrationAction.OnSave -> save()
            RegistrationAction.OnSaveNow -> saveNow()
            RegistrationAction.OnRegisterAnother -> viewModelScope.launch {
                _events.send(RegistrationEvent.RegisterAnother(args.activityId))
            }
            RegistrationAction.OnViewRecord -> (state.value.outcome as? RegOutcome.Saved)?.let { saved ->
                viewModelScope.launch { _events.send(RegistrationEvent.OpenRecord(saved.recordId)) }
            }
            RegistrationAction.OnGoToday -> viewModelScope.launch { _events.send(RegistrationEvent.Exit) }
        }
    }

    // ------------------------------------------------------------ pasos

    private fun onContinue() {
        when (_state.value.step) {
            RegStep.DOCUMENT -> {
                if (!form.documentValid()) {
                    _state.update { it.copy(documentError = true) }
                    return
                }
                if (_state.value.blockingMatch != null) return
                next()
            }
            RegStep.PERSON -> continuePerson()
            RegStep.CONSENT -> Unit // Lo decide la firma o «No acepta».
            RegStep.EXAMS -> {
                val c = form.choices.value
                if (c.exams.isEmpty() && c.testTaken != false) {
                    _state.update { it.copy(sheet = RegSheet.NO_TESTS) }
                    return
                }
                next()
            }
            RegStep.SURVEY -> nextQuestion()
            RegStep.REVIEW -> save()
        }
    }

    /** Valida los datos de la persona. Falso si algo está mal escrito o falta el nombre. */
    private fun validatePerson(): Boolean {
        val minor = form.isMinor(_state.value.context.form)
        val errors = _state.value.copy(
            nameError = form.fullName.isBlank(),
            ageError = form.ageInvalid(),
            phoneError = form.phoneInvalid(),
            extraPhoneError = form.extraPhoneInvalid(),
            companionError = minor && form.fields.guardianName.text.isBlank(),
        )
        _state.value = errors
        return !(errors.nameError || errors.ageError || errors.phoneError || errors.extraPhoneError || errors.companionError)
    }

    /**
     * «Completar luego»: guarda al participante con lo que tiene. Solo exige nombre y que lo
     * escrito sea válido; la firma, las pruebas y la encuesta quedan pendientes en su ficha.
     */
    private fun saveNow() {
        val s = _state.value
        if (s.step == RegStep.DOCUMENT) return
        if (s.step == RegStep.PERSON) {
            if (!validatePerson()) return
        } else if (form.fullName.isBlank()) {
            _state.update { it.copy(nameError = true) }
            goTo(RegStep.PERSON)
            return
        }
        save()
    }

    private fun continuePerson() {
        if (!validatePerson()) return
        val phone = form.phone
        if (isValidPhone(phone) && phone != confirmedPhone) {
            _state.update { it.copy(sheet = RegSheet.PHONE_READBACK, phoneReadback = groupPhone(phone)) }
            return
        }
        next()
    }

    private fun next() {
        val s = _state.value
        if (s.returnToReview && s.step != RegStep.REVIEW) {
            goTo(RegStep.REVIEW)
            return
        }
        val index = s.steps.indexOf(s.step)
        s.steps.getOrNull(index + 1)?.let(::goTo)
    }

    private fun onBack() {
        val s = _state.value
        when {
            s.outcome != null -> viewModelScope.launch { _events.send(RegistrationEvent.Exit) }
            s.sheet != null -> _state.update { it.copy(sheet = null) }
            s.step == RegStep.SURVEY && s.questionIndex > 0 && !s.returnToReview ->
                _state.update { it.copy(questionIndex = it.questionIndex - 1) }
            s.returnToReview && s.step != RegStep.REVIEW -> goTo(RegStep.REVIEW)
            s.step == RegStep.DOCUMENT -> exit()
            else -> {
                val previous = s.steps.getOrNull(s.steps.indexOf(s.step) - 1) ?: return exit()
                goTo(previous, fromBack = true)
            }
        }
    }

    private fun exit() {
        viewModelScope.launch {
            val record = current()
            if (record == null || (record.dni.isBlank() && record.fullName.isBlank())) {
                base?.let { recordRepository.discardDraft(it.id) }
            } else {
                recordRepository.saveDraft(record)
            }
            audio.release()
            _events.send(RegistrationEvent.Exit)
        }
    }

    private fun goTo(step: RegStep, fromBack: Boolean = false) {
        val s = _state.value
        val questionIndex = when {
            step != RegStep.SURVEY -> 0
            fromBack -> (s.context.questions.size - 1).coerceAtLeast(0)
            else -> 0
        }
        _state.update {
            it.copy(
                step = step,
                questionIndex = questionIndex,
                returnToReview = it.returnToReview && step != RegStep.REVIEW,
                signatureError = false,
                showLegal = false,
            )
        }
        if (step == RegStep.CONSENT) prepareConsent()
        if (step == RegStep.REVIEW) refreshReview()
        persistDraft()
    }

    private fun persistDraft() {
        val record = current() ?: return
        if (record.dni.isBlank() && record.fullName.isBlank()) return
        viewModelScope.launch { recordRepository.saveDraft(record) }
    }

    private fun current(): BeneficiaryRecord? = base?.let { form.applyAll(it) }

    // ------------------------------------------------------------ documento

    private suspend fun lookup(type: DocumentType, number: String) {
        if (number.length != type.length) {
            _state.update { it.copy(matches = persistentListOf()) }
            return
        }
        val own = base?.id
        val campaigns = campaignRepository.campaigns.first()
        val found = recordRepository.findByDocument(type, number)
            .filter { it.id != own && it.status == RecordStatus.SAVED }
            .sortedByDescending { it.updatedAt }
        val matches = found.map { r ->
            val ctx = campaigns.findActivity(r.activityId)
            MatchUi(
                recordId = r.id,
                name = r.fullName,
                where = listOfNotNull(
                    ctx?.let { if (it.campaign.id == campaign?.id) activityLabel(it.activity) else "${it.campaign.name} · ${activityLabel(it.activity)}" },
                ).joinToString(),
                sameActivity = r.activityId != null && r.activityId == activity?.id,
            )
        }.toImmutableList()
        _state.update { it.copy(matches = matches, documentError = false) }
        // DNI completo y nadie con ese número: avanza solo, una vez (M-50).
        if (matches.isEmpty() && type == DocumentType.DNI && !autoAdvanced && _state.value.step == RegStep.DOCUMENT) {
            autoAdvanced = true
            next()
        }
    }

    // ------------------------------------------------------------ consentimiento

    private fun prepareConsent() {
        val minor = form.isMinor(_state.value.context.form)
        val name = form.fullName
        val guardian = form.fields.guardianName.text.toString().trim()
        val role = if (minor) SignerRole.GUARDIAN else SignerRole.SELF
        _state.update {
            it.copy(
                minor = minor,
                signerName = if (minor) guardian else name,
                consentText = consentText(templates, role, name, form.document, guardian),
            )
        }
    }

    private fun sign(signature: ImageBitmap?) {
        val record = base ?: return
        if (signature == null) {
            _state.update { it.copy(signatureError = true) }
            return
        }
        viewModelScope.launch {
            val previous = form.choices.value.consent.signaturePath
            val png = signatureEncoder.encode(signature)
            val path = recordRepository.storeSignature(record.id, png)
            if (previous != null && previous != path) recordRepository.deleteFile(previous)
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
            next()
        }
    }

    /** No acepta: se registra así y termina (FL-07). Lo demás no se pregunta. */
    private fun refuse() {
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
        _state.update { it.copy(sheet = null) }
        viewModelScope.launch {
            val record = current() ?: return@launch
            recordRepository.save(record)
            syncRepository.requestPush()
            _state.update { it.copy(outcome = RegOutcome.Closed(record.fullName)) }
        }
    }

    // ------------------------------------------------------------ encuesta

    private fun answer(option: String) {
        val s = _state.value
        val question = s.context.questions.getOrNull(s.questionIndex) ?: return
        form.onAction(FormAction.Answer(question.id, option, question.multiple))
        if (!question.multiple) {
            // 300 ms para ver la marca antes de pasar (M-54).
            answerJob?.cancel()
            answerJob = viewModelScope.launch {
                delay(300)
                nextQuestion()
            }
        }
    }

    private fun nextQuestion() {
        val s = _state.value
        if (s.step != RegStep.SURVEY) return
        if (s.questionIndex < s.context.questions.size - 1 && !s.returnToReview) {
            _state.update { it.copy(questionIndex = it.questionIndex + 1) }
            persistDraft()
        } else {
            next()
        }
    }

    // ------------------------------------------------------------ revisar y guardar

    private fun refreshReview() {
        val record = current() ?: return
        _state.update {
            it.copy(missing = record.missing(activity, it.context.questionIds).toImmutableList(), minor = record.isMinor)
        }
    }

    private fun jumpTo(item: MissingItem) {
        val step = when (item) {
            MissingItem.DOCUMENT -> RegStep.DOCUMENT
            MissingItem.NAME, MissingItem.SEX, MissingItem.AGE, MissingItem.PHONE, MissingItem.INSURANCE,
            MissingItem.COMPANION,
            -> RegStep.PERSON
            MissingItem.CONSENT -> RegStep.CONSENT
            MissingItem.RESULTS -> RegStep.EXAMS
            MissingItem.SURVEY -> RegStep.SURVEY
        }
        if (step !in _state.value.steps) return
        if (step == RegStep.SURVEY) {
            val answers = form.choices.value.answers
            val first = _state.value.context.questions.indexOfFirst { answers[it.id].isNullOrEmpty() }.coerceAtLeast(0)
            _state.update { it.copy(returnToReview = false) }
            goTo(step)
            _state.update { it.copy(questionIndex = first) }
            return
        }
        _state.update { it.copy(returnToReview = true) }
        goTo(step)
    }

    private fun save() {
        val record = current()?.let(::dropEmptyCompanion) ?: return
        if (_state.value.saving) return
        if (record.fullName.isBlank()) {
            _state.update { it.copy(nameError = true) }
            goTo(RegStep.PERSON)
            return
        }
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            audio.release()
            val saved = recordRepository.save(record)
            audio.discardCreated(keep = saved.audio?.path)
            syncRepository.requestPush()
            _state.update {
                it.copy(saving = false, outcome = RegOutcome.Saved(saved.id, saved.fullName, saved.hasFinding))
            }
        }
    }

    // ------------------------------------------------------------ audio

    private fun onRecordClick() {
        if (_state.value.audio.recording) {
            stopRecording()
        } else {
            viewModelScope.launch { _events.send(RegistrationEvent.RequestMicPermission) }
        }
    }

    private fun startRecording() {
        val record = base ?: return
        audio.start(record.id) { viewModelScope.launch { stopRecording() } }
    }

    private fun stopRecording() {
        val note = audio.stop() ?: return
        form.update { it.copy(audio = note) }
    }

    override fun onCleared() {
        audio.release()
        super.onCleared()
    }
}

/** Un adulto sin acompañante abierto no guarda el parentesco suelto. */
private fun dropEmptyCompanion(record: BeneficiaryRecord): BeneficiaryRecord =
    if (record.guardianName.isNullOrBlank() && !record.isMinor) record.copy(guardianName = null, guardianRelationship = null) else record

/** «Día 2 · Huancané» */
internal fun activityLabel(activity: Activity): String = "Día ${activity.day} · ${activity.place}"
