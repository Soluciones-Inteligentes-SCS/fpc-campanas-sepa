package pe.fpc.campanas.feature.records

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.WorkContextRepository
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Finding
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SectionConflict
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.missing

@Immutable
data class OtherActivityUi(val recordId: String, val label: String)

@Immutable
data class ParticipantDetailState(
    val loading: Boolean = true,
    val record: BeneficiaryRecord? = null,
    val campaignName: String = "",
    val activityLabel: String = "",
    val examNames: Map<String, String> = emptyMap(),
    val surveyTotal: Int = 0,
    /** Puntaje de la encuesta (lo marcado, sobre el máximo); `null` si no puntúa. */
    val surveyScore: Pair<Int, Int>? = null,
    val groupTestMax: Int? = null,
    val missing: ImmutableList<MissingItem> = persistentListOf(),
    val sections: ImmutableList<RecordSection> = persistentListOf(),
    val findings: ImmutableList<Finding> = persistentListOf(),
    val others: ImmutableList<OtherActivityUi> = persistentListOf(),
    /** Se puede registrar en la actividad de hoy (otra distinta y aún sin esta persona). */
    val registerHere: String? = null,
    val conflict: SectionConflict? = null,
)

sealed interface ParticipantDetailAction {
    data class OnEdit(val section: RecordSection) : ParticipantDetailAction
    data class OnMissing(val item: MissingItem) : ParticipantDetailAction
    data class OnResolve(val keepMine: Boolean) : ParticipantDetailAction
    data object OnRetry : ParticipantDetailAction
    data object OnRegisterHere : ParticipantDetailAction
    data class OnOpen(val recordId: String) : ParticipantDetailAction
}

sealed interface ParticipantDetailEvent {
    data class Edit(val recordId: String, val section: RecordSection) : ParticipantDetailEvent
    data class Open(val recordId: String) : ParticipantDetailEvent
    data class Register(val activityId: String, val documentType: String, val document: String) : ParticipantDetailEvent
}

/** Ficha del participante (M-31): todo de la persona, por secciones, con «Editar» en cada una. */
class ParticipantViewModel(
    private val recordId: String,
    private val recordRepository: RecordRepository,
    campaignRepository: CampaignRepository,
    workContext: WorkContextRepository,
    private val syncRepository: SyncRepository,
) : ViewModel() {

    private val _events = Channel<ParticipantDetailEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    val state: StateFlow<ParticipantDetailState> = combine(
        recordRepository.records,
        campaignRepository.campaigns,
        campaignRepository.surveys,
        campaignRepository.cancerTypes,
        workContext.state,
    ) { records, campaigns, surveys, cancerTypes, context ->
        val record = records.firstOrNull { it.id == recordId }
            ?: return@combine ParticipantDetailState(loading = false)
        val ctx = campaigns.findActivity(record.activityId)
        val questionIds = questionIds(campaigns, surveys, record)
        val sameDocument = records.filter {
            // Sin documento no se puede saber si es la misma persona en otra actividad.
            record.hasDocument && it.id != record.id && it.status == RecordStatus.SAVED &&
                it.documentType == record.documentType && it.dni == record.dni
        }
        val here = context.selected?.activity
        val sections = RecordSection.entries.filter { s ->
            when (s) {
                // Cualquier participante puede tener acompañante (obligatorio en menores).
                RecordSection.COMPANION -> true
                RecordSection.CONSENT -> ctx?.activity?.requiresConsent ?: true
                RecordSection.EXAMS -> ctx?.activity?.hasScreening == true || record.examsTaken.isNotEmpty()
                RecordSection.SURVEY -> questionIds.isNotEmpty() || record.surveyAnswers.isNotEmpty()
                RecordSection.GROUP_TEST -> ctx?.campaign?.groupTestMax != null || record.groupTest != null
                else -> true
            }
        }
        ParticipantDetailState(
            loading = false,
            record = record,
            campaignName = ctx?.campaign?.name.orEmpty(),
            activityLabel = ctx?.activity?.let { "Día ${it.day} · ${it.place}" }.orEmpty(),
            examNames = cancerTypes.flatMap { it.exams }.associate { it.id to it.name },
            surveyTotal = questionIds.size,
            surveyScore = surveyScore(campaigns, surveys, record),
            groupTestMax = ctx?.campaign?.groupTestMax,
            missing = record.missing(ctx?.activity, questionIds).toImmutableList(),
            sections = sections.toImmutableList(),
            findings = record.findings.toImmutableList(),
            others = sameDocument.map { r ->
                val o = campaigns.findActivity(r.activityId)
                OtherActivityUi(
                    r.id,
                    listOfNotNull(o?.campaign?.name, o?.activity?.let { "Día ${it.day} · ${it.place}" }).joinToString(" · "),
                )
            }.toImmutableList(),
            registerHere = here?.id?.takeIf { id ->
                record.hasDocument && id != record.activityId && sameDocument.none { it.activityId == id }
            },
            conflict = record.conflict,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ParticipantDetailState())

    fun onAction(action: ParticipantDetailAction) {
        when (action) {
            is ParticipantDetailAction.OnEdit -> send(ParticipantDetailEvent.Edit(recordId, action.section))
            is ParticipantDetailAction.OnMissing -> send(ParticipantDetailEvent.Edit(recordId, sectionOf(action.item)))
            is ParticipantDetailAction.OnResolve -> viewModelScope.launch {
                recordRepository.resolveConflict(recordId, action.keepMine)
                syncRepository.requestPush()
            }
            ParticipantDetailAction.OnRetry -> viewModelScope.launch {
                recordRepository.retry(recordId)
                syncRepository.requestPush()
            }
            ParticipantDetailAction.OnRegisterHere -> {
                val s = state.value
                val record = s.record ?: return
                val activity = s.registerHere ?: return
                send(ParticipantDetailEvent.Register(activity, record.documentType.name, record.dni))
            }
            is ParticipantDetailAction.OnOpen -> send(ParticipantDetailEvent.Open(action.recordId))
        }
    }

    private fun send(event: ParticipantDetailEvent) {
        viewModelScope.launch { _events.send(event) }
    }
}

internal fun sectionOf(item: MissingItem): RecordSection = when (item) {
    MissingItem.DOCUMENT -> RecordSection.DOCUMENT
    MissingItem.NAME, MissingItem.SEX, MissingItem.AGE, MissingItem.INSURANCE -> RecordSection.IDENTITY
    MissingItem.PHONE -> RecordSection.CONTACT
    MissingItem.COMPANION -> RecordSection.COMPANION
    MissingItem.CONSENT -> RecordSection.CONSENT
    MissingItem.RESULTS -> RecordSection.EXAMS
    MissingItem.SURVEY -> RecordSection.SURVEY
}
