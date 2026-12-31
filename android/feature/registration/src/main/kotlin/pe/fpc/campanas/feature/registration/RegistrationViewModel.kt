package pe.fpc.campanas.feature.registration

import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.snapshotFlow
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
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
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.model.Activity
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Campaign
import pe.fpc.campanas.core.model.Consent
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.Form
import pe.fpc.campanas.core.model.HEALTH_CENTER_RELATION
import pe.fpc.campanas.core.model.RecordOrigin
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SyncState
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.isValidPhone
import pe.fpc.campanas.feature.registration.form.FormAction
import pe.fpc.campanas.feature.registration.form.FormContext
import pe.fpc.campanas.feature.registration.form.RecordForm
import pe.fpc.campanas.feature.registration.form.drawQuestions
import pe.fpc.campanas.feature.registration.form.formContext
import java.util.UUID
import kotlin.time.Clock

/**
 * Registro de un participante, una pregunta por tarjeta (propuesta en Lienzo, pantallas 01 a
 * 12). Solo pide los datos de la persona; al guardar muestra «Ficha guardada», desde donde se
 * sigue con el consentimiento, la encuesta y el tamizaje en el orden que se quiera.
 *
 * Con una ficha ya guardada ([RegistrationState.editing]) abre su resumen: cada «Editar» lleva a
 * la pregunta y al guardar se envía solo cada sección que cambió.
 */
@OptIn(kotlinx.coroutines.FlowPreview::class)
class RegistrationViewModel(
    private val args: RegistrationArgs,
    private val campaignRepository: CampaignRepository,
    private val recordRepository: RecordRepository,
    private val workdayRepository: WorkdayRepository,
    private val authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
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
    private var context: FormContext = FormContext()
    private var hubJob: Job? = null

    init {
        viewModelScope.launch { load() }
        form.choices.onEach { choices -> _state.update { it.copy(choices = choices) } }.launchIn(viewModelScope)
        snapshotFlow { form.fields.age.text.toString() }
            .onEach { refreshSteps() }
            .launchIn(viewModelScope)
        // Búsqueda en el padrón al completar el documento.
        combine(snapshotFlow { form.document }, form.choices) { number, choices -> choices.documentType to number }
            .distinctUntilChanged()
            .debounce(150)
            .onEach { (type, number) -> lookup(type, number) }
            .launchIn(viewModelScope)
        // Al escribir se borra el error de la pregunta.
        combine(form.textChanges, form.choices) { _, _ -> Unit }
            .onEach { _state.update { if (it.error != null) it.copy(error = null) else it } }
            .launchIn(viewModelScope)
    }

    private suspend fun load() {
        val existing = args.recordId?.let { recordRepository.get(it) }
        val editing = existing?.status == RecordStatus.SAVED
        val campaigns = campaignRepository.campaigns.first()
        val ctx = campaigns.findActivity(existing?.activityId ?: args.activityId)
        val user = authRepository.currentUser.first()
        val workday = if (editing) null else workdayRepository.today()
        if (user == null || (!editing && (ctx == null || workday == null))) {
            _state.update { it.copy(loading = false, missingActivity = true) }
            return
        }
        if (!editing && ctx != null) {
            // Ventana de acceso a la campaña y vigencia de la sesión, con la hora confiable.
            val now0 = clock.now()
            val sessionUntil = authRepository.accessUntil.first()
            val open = ctx.campaign.isOpenAt(now0) && (sessionUntil == null || now0 <= sessionUntil)
            if (!open && args.recordId == null) {
                _state.update { it.copy(loading = false, accessClosed = true) }
                return
            }
        }
        campaign = ctx?.campaign
        activity = ctx?.activity
        val surveys = campaignRepository.surveys.first()
        val draft = existing?.takeIf { it.status == RecordStatus.DRAFT }
        val drawn = existing?.surveyQuestionIds?.takeIf { it.isNotEmpty() } ?: drawQuestions(ctx?.activity, surveys)
        context = formContext(
            form = ctx?.campaign?.form ?: existing?.form ?: Form.ADULT,
            activity = ctx?.activity,
            freeText = ctx?.campaign?.freeTextScreenings.orEmpty(),
            cancerTypes = campaignRepository.cancerTypes.first(),
            surveys = surveys,
            drawn = drawn,
        )

        val now = clock.now()
        base = existing ?: BeneficiaryRecord(
            id = UUID.randomUUID().toString(), userId = user.id, workdayId = workday!!.id,
            campaignId = ctx!!.campaign.id, activityId = ctx.activity.id, form = ctx.campaign.form,
            status = RecordStatus.DRAFT, documentType = DocumentType.DNI, dni = "", fullName = "", sex = null,
            age = null, weightKg = null, heightCm = null, guardianName = null, guardianRelationship = null,
            phone = "", extraContactName = null, extraPhone = null, insurance = null, testTaken = null,
            priorSymptoms = null, observationText = null, audio = null, transcription = null,
            examsTaken = emptyList(), examResults = emptyMap(), medicalIndication = null, followUp = false,
            surveyAnswers = emptyMap(), consent = Consent(), createdAt = now, updatedAt = now,
            syncState = SyncState.PENDING, origin = RecordOrigin.APP, registeredByName = user.name,
        )
        existing?.let(form::load)
        form.update { it.copy(surveyQuestionIds = drawn.toImmutableList()) }

        var docChoice: DocChoice? = existing?.let { r ->
            when {
                r.dni.isBlank() && (editing || r.fullName.isNotBlank()) -> DocChoice.NONE
                r.dni.isBlank() -> null
                else -> DocChoice.valueOf(r.documentType.name)
            }
        }
        if (existing == null && args.document != null) {
            val type = args.documentType?.let { t -> DocumentType.entries.firstOrNull { it.name == t } } ?: DocumentType.DNI
            form.onAction(FormAction.SetDocumentType(type))
            form.fields.document.setTextAndPlaceCursorAtEnd(args.document)
            docChoice = DocChoice.valueOf(type.name)
            // Viene de otra actividad o de una búsqueda: se usan los datos que ya hay.
            recordRepository.findByDocument(type, args.document)
                .filter { it.status == RecordStatus.SAVED }
                .maxByOrNull { it.updatedAt }
                ?.let(form::prefillPerson)
        }
        val contact = existing?.let(::contactOf)
        val healthCenter = ctx?.activity?.let { it.healthFacility?.takeIf { f -> f.isNotBlank() } ?: it.place }.orEmpty()
        _state.update {
            it.copy(
                loading = false,
                editing = editing,
                campaignName = ctx?.campaign?.name.orEmpty(),
                activityLabel = ctx?.activity?.let(::activityLabel).orEmpty(),
                healthCenter = healthCenter,
                awareness = context.form == Form.AWARENESS,
                docChoice = docChoice,
                contact = contact,
                summary = editing || (draft != null && draft.fullName.isNotBlank()),
            )
        }
        refreshSteps()
        if (!editing && args.document != null && existing == null) goToStep(Step.NAME)
    }

    private fun contactOf(r: BeneficiaryRecord): ContactMode? = when {
        isValidPhone(r.phone) -> ContactMode.SELF
        r.extraContactRelation == HEALTH_CENTER_RELATION -> ContactMode.HEALTH_CENTER
        !r.extraContactName.isNullOrBlank() || !r.extraPhone.isNullOrBlank() -> ContactMode.COMPANION
        r.phone.isNotBlank() -> ContactMode.SELF
        else -> null
    }

    // ------------------------------------------------------------ pasos

    private fun stepsFor(s: RegistrationState): List<Step> = buildList {
        add(Step.DOC_TYPE)
        if (s.docChoice != DocChoice.NONE) add(Step.DOC_NUMBER)
        add(Step.NAME)
        add(Step.SEX)
        add(Step.AGE)
        if (form.isMinor(context.form)) {
            add(Step.GUARDIAN_NAME)
            add(Step.GUARDIAN_RELATION)
        }
        if (!s.awareness) add(Step.INSURANCE)
        add(Step.CONTACT)
        when (s.contact) {
            ContactMode.SELF -> add(Step.PHONE)
            ContactMode.COMPANION -> {
                add(Step.COMPANION_NAME)
                add(Step.COMPANION_RELATION)
                add(Step.COMPANION_PHONE)
            }
            else -> Unit
        }
    }

    /** Recalcula las preguntas sin perder la actual. */
    private fun refreshSteps() {
        _state.update { s ->
            val current = s.steps.getOrNull(s.index)
            val steps = stepsFor(s)
            val index = current?.let { steps.indexOf(it) }?.takeIf { it >= 0 } ?: s.index.coerceAtMost(steps.size - 1)
            s.copy(steps = steps.toImmutableList(), index = index, minor = form.isMinor(context.form))
        }
    }

    /** Error de [step] con lo que hay, o `null` si está completa. */
    private fun problem(step: Step): String? {
        val s = _state.value
        val c = form.choices.value
        val f = form.fields
        return when (step) {
            Step.DOC_TYPE -> "Elige una opción.".takeIf { s.docChoice == null }
            Step.DOC_NUMBER -> {
                val type = c.documentType
                when {
                    form.document.length != type.length ->
                        "El ${type.label()} tiene ${type.length} dígitos."
                    s.blockingMatch != null -> "Ya está registrada en esta actividad. Abre su ficha."
                    else -> null
                }
            }
            Step.NAME -> "Escribe su nombre completo.".takeIf { form.fullName.isBlank() }
            Step.SEX -> "Elige una opción.".takeIf { c.sex == null }
            Step.AGE -> "Escribe una edad entre 0 y 120.".takeIf { f.age.text.isEmpty() || form.ageInvalid() }
            Step.GUARDIAN_NAME -> "Escribe el nombre de quien la acompaña.".takeIf { f.guardianName.text.isBlank() }
            Step.GUARDIAN_RELATION -> "Elige una opción.".takeIf { c.relationship == null }
            Step.INSURANCE -> "Elige una opción.".takeIf { c.insurance == null }
            Step.CONTACT -> "Elige una opción.".takeIf { s.contact == null }
            Step.PHONE -> "Debe tener 9 dígitos y empezar con 9.".takeIf { !isValidPhone(form.phone) }
            Step.COMPANION_NAME -> "Escribe el nombre del acompañante.".takeIf { f.extraContactName.text.isBlank() }
            Step.COMPANION_RELATION -> "Elige una opción.".takeIf { c.contactRelation == null }
            Step.COMPANION_PHONE -> "Debe tener 9 dígitos y empezar con 9.".takeIf { !isValidPhone(f.extraPhone.text.toString()) }
        }
    }

    fun onAction(action: RegistrationAction) {
        when (action) {
            is RegistrationAction.OnDocChoice -> {
                if (action.choice == DocChoice.NONE) {
                    form.fields.document.clearText()
                } else {
                    form.onAction(FormAction.SetDocumentType(DocumentType.valueOf(action.choice.name)))
                }
                _state.update { it.copy(docChoice = action.choice, error = null) }
                refreshSteps()
            }
            is RegistrationAction.OnSex -> form.onAction(FormAction.SetSex(action.sex))
            is RegistrationAction.OnInsurance -> form.onAction(FormAction.SetInsurance(action.insurance))
            is RegistrationAction.OnGuardianRelation -> form.onAction(FormAction.SetRelationship(action.relation))
            is RegistrationAction.OnContact -> {
                _state.update { it.copy(contact = action.mode, error = null) }
                refreshSteps()
            }
            is RegistrationAction.OnCompanionRelation -> form.update { it.copy(contactRelation = action.relation) }
            RegistrationAction.OnNext -> next()
            RegistrationAction.OnPrevious -> previous()
            RegistrationAction.OnFinish -> showSummary()
            is RegistrationAction.OnEdit -> {
                _state.update { it.copy(summary = false, fromSummary = true, error = null) }
                goToStep(action.step)
            }
            RegistrationAction.OnSummaryBack -> if (_state.value.editing) close() else {
                _state.update { it.copy(summary = false, fromSummary = false, index = it.steps.size - 1) }
            }
            RegistrationAction.OnSave -> save()
            is RegistrationAction.OnUseMatch -> viewModelScope.launch {
                recordRepository.get(action.recordId)?.let(form::prefillPerson)
                _state.update { it.copy(matches = it.matches.filter { m -> m.recordId != action.recordId }.toImmutableList()) }
                applyContactFromForm()
                next()
            }
            is RegistrationAction.OnOpenMatch -> send(RegistrationEvent.OpenRecord(action.recordId))
            RegistrationAction.OnClose -> close()
            is RegistrationAction.OnOpenSection -> _state.value.saved?.let { send(RegistrationEvent.OpenSection(it.recordId, action.section)) }
            RegistrationAction.OnViewRecord -> _state.value.saved?.let { send(RegistrationEvent.OpenRecord(it.recordId)) }
            RegistrationAction.OnRegisterAnother -> send(RegistrationEvent.RegisterAnother(base?.activityId ?: args.activityId))
        }
    }

    /** Al usar los datos de otra ficha se deduce cómo contactarla. */
    private fun applyContactFromForm() {
        val record = current() ?: return
        _state.update { it.copy(contact = contactOf(record)) }
        refreshSteps()
    }

    private fun next() {
        val s = _state.value
        val error = problem(s.step)
        if (error != null) {
            _state.update { it.copy(error = error, errorTick = it.errorTick + 1) }
            return
        }
        persistDraft()
        if (s.fromSummary) {
            // Sigue con lo que la edición dejó por completar; si nada, vuelve al resumen.
            val pending = s.steps.drop(s.index + 1).firstOrNull { problem(it) != null }
            if (pending != null) goToStep(pending) else showSummary()
            return
        }
        if (s.index >= s.steps.size - 1) showSummary() else _state.update { it.copy(index = it.index + 1, error = null) }
    }

    private fun previous() {
        val s = _state.value
        when {
            s.summary -> onAction(RegistrationAction.OnSummaryBack)
            s.fromSummary -> showSummary()
            s.index > 0 -> _state.update { it.copy(index = it.index - 1, error = null) }
            else -> close()
        }
    }

    private fun goToStep(step: Step) {
        refreshSteps()
        _state.update { s -> s.copy(index = s.steps.indexOf(step).coerceAtLeast(0), error = null) }
    }

    private fun showSummary() {
        persistDraft()
        _state.update { it.copy(summary = true, fromSummary = false, error = null) }
    }

    private fun close() {
        viewModelScope.launch {
            if (!_state.value.editing && _state.value.saved == null) {
                val record = current()
                if (record == null || (record.dni.isBlank() && record.fullName.isBlank())) {
                    base?.let { recordRepository.discardDraft(it.id) }
                } else {
                    recordRepository.saveDraft(record)
                }
            }
            _events.send(RegistrationEvent.Exit)
        }
    }

    private fun persistDraft() {
        if (_state.value.editing) return
        val record = current() ?: return
        if (record.dni.isBlank() && record.fullName.isBlank()) return
        viewModelScope.launch { recordRepository.saveDraft(record) }
    }

    /** La ficha con lo escrito, y el contacto según la opción elegida. */
    private fun current(): BeneficiaryRecord? {
        val record = base?.let { form.applyAll(it) } ?: return null
        val withDoc = if (_state.value.docChoice == DocChoice.NONE) record.copy(dni = "") else record
        val contact = when (_state.value.contact) {
            ContactMode.SELF -> withDoc.copy(extraContactName = null, extraContactRelation = null, extraPhone = null)
            ContactMode.COMPANION -> withDoc.copy(phone = "")
            ContactMode.HEALTH_CENTER -> withDoc.copy(
                phone = "",
                extraPhone = null,
                extraContactName = _state.value.healthCenter.ifBlank { null },
                extraContactRelation = HEALTH_CENTER_RELATION,
            )
            null -> withDoc
        }
        // Un adulto no guarda acompañante que firma.
        return if (!contact.isMinor) contact.copy(guardianName = null, guardianRelationship = null) else contact
    }

    // ------------------------------------------------------------ documento

    private suspend fun lookup(type: DocumentType, number: String) {
        if (number.length != type.length) {
            _state.update { it.copy(matches = persistentListOf()) }
            return
        }
        val own = base?.id
        val campaigns = campaignRepository.campaigns.first()
        val matches = recordRepository.findByDocument(type, number)
            .filter { it.id != own && it.status == RecordStatus.SAVED }
            .sortedByDescending { it.updatedAt }
            .map { r ->
                val ctx = campaigns.findActivity(r.activityId)
                MatchUi(
                    recordId = r.id,
                    name = r.fullName,
                    where = ctx?.let {
                        if (it.campaign.id == campaign?.id) activityLabel(it.activity) else "${it.campaign.name} · ${activityLabel(it.activity)}"
                    }.orEmpty(),
                    sameActivity = r.activityId != null && r.activityId == (base?.activityId),
                )
            }.toImmutableList()
        _state.update { it.copy(matches = matches) }
    }

    // ------------------------------------------------------------ guardar

    private fun save() {
        if (_state.value.saving) return
        val record = current() ?: return
        if (record.fullName.isBlank()) {
            _state.update { it.copy(summary = false, fromSummary = true) }
            goToStep(Step.NAME)
            _state.update { it.copy(error = "Escribe su nombre completo.", errorTick = it.errorTick + 1) }
            return
        }
        if (_state.value.blockingMatch != null) {
            _state.update { it.copy(summary = false, fromSummary = true) }
            goToStep(Step.DOC_NUMBER)
            return
        }
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            if (_state.value.editing) {
                saveSections(record)
                _state.update { it.copy(saving = false) }
                _events.send(RegistrationEvent.Exit)
                return@launch
            }
            val saved = recordRepository.save(record)
            syncRepository.requestPush()
            _state.update { it.copy(saving = false) }
            observeSaved(saved.id)
        }
    }

    /** Corrección de una ficha guardada: solo las secciones que cambiaron. */
    private suspend fun saveSections(edited: BeneficiaryRecord) {
        val original = base ?: return
        val sections = listOf(RecordSection.DOCUMENT, RecordSection.IDENTITY, RecordSection.CONTACT, RecordSection.COMPANION)
        var changed = false
        for (section in sections) {
            if (sectionOf(edited, section) == sectionOf(original, section)) continue
            recordRepository.saveSection(original.id, section) { r -> copySection(r, edited, section) }
            changed = true
        }
        if (changed) syncRepository.requestPush()
    }

    private fun sectionOf(r: BeneficiaryRecord, section: RecordSection): List<Any?> = when (section) {
        RecordSection.DOCUMENT -> listOf(r.documentType, r.dni)
        RecordSection.IDENTITY -> listOf(r.fullName, r.sex, r.age, r.insurance)
        RecordSection.CONTACT -> listOf(r.phone, r.extraContactName, r.extraContactRelation, r.extraPhone)
        RecordSection.COMPANION -> listOf(r.guardianName, r.guardianRelationship)
        else -> emptyList()
    }

    private fun copySection(target: BeneficiaryRecord, from: BeneficiaryRecord, section: RecordSection) = when (section) {
        RecordSection.DOCUMENT -> target.copy(documentType = from.documentType, dni = from.dni)
        RecordSection.IDENTITY -> target.copy(fullName = from.fullName, sex = from.sex, age = from.age, insurance = from.insurance)
        RecordSection.CONTACT -> target.copy(
            phone = from.phone,
            extraContactName = from.extraContactName,
            extraContactRelation = from.extraContactRelation,
            extraPhone = from.extraPhone,
        )
        RecordSection.COMPANION -> target.copy(guardianName = from.guardianName, guardianRelationship = from.guardianRelationship)
        else -> target
    }

    /** «Ficha guardada» se actualiza al volver del consentimiento, la encuesta o las pruebas. */
    private fun observeSaved(id: String) {
        hubJob?.cancel()
        hubJob = recordRepository.observe(id).filterNotNull().onEach { r ->
            val types = context.exams.map { it.typeName }.distinct()
            _state.update {
                it.copy(
                    saved = SavedUi(
                        recordId = r.id,
                        name = r.fullName,
                        firstName = r.fullName.substringBefore(' '),
                        requiresConsent = context.requiresConsent,
                        consent = r.consent.status,
                        surveyQuestions = context.questions.size,
                        surveyAnswered = r.surveyAnswers.isNotEmpty(),
                        screening = types.takeIf { t -> t.isNotEmpty() }?.joinToString(" · "),
                        examsDone = r.examsTaken.isNotEmpty() || r.testTaken == false,
                    ),
                )
            }
        }.launchIn(viewModelScope)
    }

    private fun send(event: RegistrationEvent) {
        viewModelScope.launch { _events.send(event) }
    }
}

internal fun DocumentType.label(): String = when (this) {
    DocumentType.DNI -> "DNI"
    DocumentType.CE -> "carné de extranjería"
    DocumentType.CPP -> "CPP"
}

/** «Día 2 · Huancané» */
internal fun activityLabel(activity: Activity): String = "Día ${activity.day} · ${activity.place}"
