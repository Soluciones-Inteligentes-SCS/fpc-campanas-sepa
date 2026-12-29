package pe.fpc.campanas.feature.campaigns.home

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.WorkContextRepository
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.WorkContext
import pe.fpc.campanas.core.model.activitiesBetween
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.missing
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.core.ui.toUiText
import pe.fpc.campanas.feature.campaigns.R
import pe.fpc.campanas.feature.campaigns.activityLabel
import pe.fpc.campanas.feature.campaigns.dateRange
import pe.fpc.campanas.feature.campaigns.localDate
import pe.fpc.campanas.feature.campaigns.plusDays
import pe.fpc.campanas.feature.campaigns.shortDay
import kotlin.time.Instant

@Immutable
data class ActivityOptionUi(
    val activityId: String,
    val campaign: String,
    /** «Día 2 · Huancané» */
    val label: String,
    val facility: String?,
    /** «PAP, IVAA · encuesta · firma» */
    val includes: String,
    val dates: String,
    val selected: Boolean,
)

@Immutable
data class DraftUi(val recordId: String, val activityId: String, val name: String, val updatedAt: Instant)

@Immutable
data class HomeState(
    val loading: Boolean = true,
    /** Nunca se descargaron campañas: es la única vez que se pide red para registrar. */
    val neverSynced: Boolean = false,
    val syncing: Boolean = false,
    val contextTitle: String? = null,
    val contextDetail: String? = null,
    val contextOutOfDate: Boolean = false,
    val needsChoice: Boolean = false,
    /** Sin actividades hoy: la próxima, si hay. */
    val nextActivity: String? = null,
    val todayCount: Int = 0,
    val todayFindings: Int = 0,
    val drafts: ImmutableList<DraftUi> = persistentListOf(),
    /** Fichas propias de hoy a las que les falta algo. */
    val missingIds: ImmutableList<String> = persistentListOf(),
    val showPicker: Boolean = false,
    val todayOptions: ImmutableList<ActivityOptionUi> = persistentListOf(),
    val otherOptions: ImmutableList<ActivityOptionUi> = persistentListOf(),
    val message: UiText? = null,
)

sealed interface HomeAction {
    data object OnRegister : HomeAction
    data object OnOpenPicker : HomeAction
    data object OnClosePicker : HomeAction
    data class OnChoose(val activityId: String) : HomeAction
    data class OnResumeDraft(val draft: DraftUi) : HomeAction
    data object OnOpenMissing : HomeAction
    data object OnDownload : HomeAction
    data object OnMessageShown : HomeAction
}

sealed interface HomeEvent {
    data class StartRegistration(val activityId: String, val recordId: String? = null) : HomeEvent
    data class OpenRecord(val recordId: String) : HomeEvent
    data object OpenParticipants : HomeEvent
}

/**
 * Hoy (M-10): registrar a la siguiente persona. El contexto (campaña y actividad) se elige una
 * vez al día; no hay jornada que abrir ni cerrar (FM-11).
 */
class HomeViewModel(
    campaignRepository: CampaignRepository,
    recordRepository: RecordRepository,
    authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
    private val workContext: WorkContextRepository,
    private val connectivity: ConnectivityObserver,
) : ViewModel() {

    private val ui = MutableStateFlow(Ui())

    private data class Ui(val showPicker: Boolean = false, val syncing: Boolean = false, val message: UiText? = null)

    private val _events = Channel<HomeEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    val state: StateFlow<HomeState> = combine(
        combine(
            campaignRepository.campaigns,
            campaignRepository.surveys,
            campaignRepository.lastSyncAt,
            campaignRepository.cancerTypes,
        ) { c, s, l, t -> Catalog(c, s, l, t.flatMap { it.exams }.associate { it.id to it.name }) },
        recordRepository.records,
        authRepository.currentUser,
        workContext.state,
        ui,
    ) { (campaigns, surveys, lastSync, examNames), records, user, context, ui ->
        val today = context.today
        val selected = context.selected
        val own = records.filter { it.userId == user?.id }
        val todays = own.filter { it.status == RecordStatus.SAVED && localDate(it.createdAt) == today }
        val missing = todays.filter { r ->
            val activity = campaigns.findActivity(r.activityId)?.activity
            val questions = surveys.filter { activity != null && it.id in activity.surveyIds }.flatMap { s -> s.questions.map { it.id } }
            r.missing(activity, questions).isNotEmpty()
        }
        val options = campaigns.activitiesBetween(plusDays(today, -7), plusDays(today, 7))
        fun WorkContext.toOption() = ActivityOptionUi(
            activityId = activity.id,
            campaign = campaign.name,
            label = activityLabel(activity),
            facility = activity.healthFacility,
            includes = includes(this, examNames),
            dates = dateRange(activity.startDate, activity.endDate),
            selected = selected?.activity?.id == activity.id,
        )
        val next = campaigns.activitiesBetween(plusDays(today, 1), plusDays(today, 60)).firstOrNull()
        HomeState(
            loading = false,
            neverSynced = lastSync == null && campaigns.isEmpty(),
            syncing = ui.syncing,
            contextTitle = selected?.campaign?.name,
            contextDetail = selected?.let { listOfNotNull(activityLabel(it.activity), it.activity.healthFacility).joinToString(" · ") },
            contextOutOfDate = context.outOfDate,
            needsChoice = context.needsChoice,
            nextActivity = next?.let { "${activityLabel(it.activity)}, ${shortDay(it.activity.startDate)}" },
            todayCount = todays.size,
            todayFindings = todays.count { it.hasFinding },
            drafts = own.filter { it.status == RecordStatus.DRAFT && (it.dni.isNotBlank() || it.fullName.isNotBlank()) }
                .sortedByDescending { it.updatedAt }
                .map { DraftUi(it.id, it.activityId.orEmpty(), it.fullName.ifBlank { it.documentLabel.orEmpty() }, it.updatedAt) }
                .toImmutableList(),
            missingIds = missing.map { it.id }.toImmutableList(),
            showPicker = ui.showPicker,
            todayOptions = context.todayOptions.map { it.toOption() }.toImmutableList(),
            otherOptions = options.filter { o -> context.todayOptions.none { it.activity.id == o.activity.id } }
                .map { it.toOption() }.toImmutableList(),
            message = ui.message,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), HomeState())

    fun onAction(action: HomeAction) {
        when (action) {
            HomeAction.OnRegister -> viewModelScope.launch {
                val id = state.value.let { s -> if (s.contextTitle == null) null else currentActivityId() }
                if (id == null) ui.update { it.copy(showPicker = true) } else _events.send(HomeEvent.StartRegistration(id))
            }
            HomeAction.OnOpenPicker -> ui.update { it.copy(showPicker = true) }
            HomeAction.OnClosePicker -> ui.update { it.copy(showPicker = false) }
            is HomeAction.OnChoose -> viewModelScope.launch {
                workContext.choose(action.activityId)
                ui.update { it.copy(showPicker = false) }
            }
            is HomeAction.OnResumeDraft -> viewModelScope.launch {
                _events.send(HomeEvent.StartRegistration(action.draft.activityId, action.draft.recordId))
            }
            HomeAction.OnOpenMissing -> viewModelScope.launch {
                val ids = state.value.missingIds
                _events.send(if (ids.size == 1) HomeEvent.OpenRecord(ids.first()) else HomeEvent.OpenParticipants)
            }
            HomeAction.OnDownload -> download()
            HomeAction.OnMessageShown -> ui.update { it.copy(message = null) }
        }
    }

    private suspend fun currentActivityId(): String? = workContext.state.first().selected?.activity?.id

    private fun download() {
        if (ui.value.syncing) return
        if (!connectivity.isOnlineNow()) {
            ui.update { it.copy(message = UiText.Resource(R.string.home_need_internet)) }
            return
        }
        viewModelScope.launch {
            ui.update { it.copy(syncing = true) }
            val result = syncRepository.syncAll()
            ui.update {
                it.copy(
                    syncing = false,
                    message = if (result is Result.Failure) result.error.toUiText() else UiText.Resource(R.string.home_downloaded),
                )
            }
        }
    }
}

private data class Catalog(
    val campaigns: List<pe.fpc.campanas.core.model.Campaign>,
    val surveys: List<pe.fpc.campanas.core.model.Survey>,
    val lastSync: Instant?,
    val examNames: Map<String, String>,
)

/** Qué se registra en la actividad: «PAP, IVAA · encuesta · firma». */
internal fun includes(context: WorkContext, examNames: Map<String, String>): String {
    val a = context.activity
    return listOfNotNull(
        a.examIds.takeIf { it.isNotEmpty() }?.joinToString(", ") { examNames[it] ?: it },
        "encuesta".takeIf { a.surveyIds.isNotEmpty() },
        "firma".takeIf { a.requiresConsent },
    ).joinToString(" · ")
}
