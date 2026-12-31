package pe.fpc.campanas.feature.campaigns.home

import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.launchIn
import kotlinx.serialization.json.Json
import pe.fpc.campanas.core.data.snapshot.ScreenSnapshotStore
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
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.onEach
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
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.model.Campaign
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.activitiesOn
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.core.ui.toUiText
import pe.fpc.campanas.feature.campaigns.activityLabel
import pe.fpc.campanas.feature.campaigns.localDate
import pe.fpc.campanas.feature.campaigns.plusDays
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.time.Instant

private val Spanish = Locale.forLanguageTag("es-PE")

private const val SNAPSHOT = "home"
private const val MIN_REFRESH_MS = 600L
private val SnapshotJson = Json { ignoreUnknownKeys = true }

@Immutable
data class ActivityOptionUi(
    val id: String,
    /** «Día 2 · C.S. Caja de Agua» */
    val label: String,
    /** «Hoy, Día 2 de 5» */
    val detail: String,
)

@Immutable
data class CampaignMiniUi(
    val id: String,
    val name: String,
    val where: String,
    /** «Hoy: Día 2 · C.S. Caja de Agua» o «Sin actividad hoy · próxima: lun 5 ene» */
    val line: String,
    val today: ImmutableList<ActivityOptionUi>,
    val nextDate: String?,
    val active: Boolean,
    /** «Consentimiento · PAP · Encuesta» */
    val includes: ImmutableList<String>,
)

@Immutable
data class UpcomingUi(val id: String, val name: String, val where: String, val day: String, val month: String)

@Immutable
data class ActiveUi(
    val activityId: String,
    val campaignId: String,
    val campaign: String,
    val activity: String,
    val today: Int,
    val mine: Int,
    val outOfDate: Boolean,
)

@Immutable
data class DraftUi(val recordId: String, val activityId: String, val name: String)

@Immutable
data class HomeState(
    val loading: Boolean = true,
    val firstName: String = "",
    /** «Martes 30 de diciembre» */
    val date: String = "",
    val online: Boolean = true,
    val pending: Int = 0,
    val problems: Int = 0,
    val sending: Boolean = false,
    /** «hoy, 7:58» */
    val lastSync: String? = null,
    /** Nunca se descargaron campañas: es la única vez que se pide red para registrar. */
    val neverSynced: Boolean = false,
    val downloading: Boolean = false,
    /** Deslizar hacia abajo: envía lo pendiente y baja campañas y padrón del servidor. */
    val refreshing: Boolean = false,
    val active: ActiveUi? = null,
    val campaigns: ImmutableList<CampaignMiniUi> = persistentListOf(),
    val upcoming: ImmutableList<UpcomingUi> = persistentListOf(),
    val drafts: ImmutableList<DraftUi> = persistentListOf(),
    /** Hoja «Activar campaña». */
    val sheet: CampaignMiniUi? = null,
    val chosen: String? = null,
    val message: UiText? = null,
)

sealed interface HomeAction {
    data class OnOpenActivate(val campaignId: String) : HomeAction
    data class OnChoose(val activityId: String) : HomeAction
    data object OnActivateAndRegister : HomeAction
    data object OnActivateOnly : HomeAction
    data object OnCloseSheet : HomeAction
    data object OnRegister : HomeAction
    data object OnSendNow : HomeAction
    data object OnDownload : HomeAction
    data object OnRefresh : HomeAction
    data class OnResumeDraft(val draft: DraftUi) : HomeAction
    data object OnMessageShown : HomeAction
}

sealed interface HomeEvent {
    data class StartRegistration(val activityId: String, val recordId: String? = null) : HomeEvent
}

/**
 * Inicio (pantallas 40 a 42): estado de conexión y envíos, la campaña activa y las campañas
 * activas y próximas. Activar una campaña es elegir en qué actividad se registra hoy; queda
 * activa todo el día en el teléfono, también sin señal.
 */
class HomeViewModel(
    campaignRepository: CampaignRepository,
    recordRepository: RecordRepository,
    authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
    private val workContext: WorkContextRepository,
    private val connectivity: ConnectivityObserver,
    private val snapshots: ScreenSnapshotStore,
) : ViewModel() {

    /** Lo último que mostró Inicio (de hoy): se dibuja ya y los datos reales lo reemplazan. */
    private val lastShown: HomeState? = snapshots.read(SNAPSHOT)
        ?.let { runCatching { SnapshotJson.decodeFromString<HomeSnapshot>(it) }.getOrNull() }
        ?.takeIf { it.today == TrustedClock.today() }
        ?.toState()

    private val toSave = MutableStateFlow<HomeState?>(null)

    private data class Ui(
        val sheet: String? = null,
        val chosen: String? = null,
        val downloading: Boolean = false,
        val refreshing: Boolean = false,
        val sending: Boolean = false,
        val message: UiText? = null,
    )

    private val ui = MutableStateFlow(Ui())

    private val _events = Channel<HomeEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    val state: StateFlow<HomeState> = combine(
        combine(campaignRepository.campaigns, campaignRepository.lastSyncAt, campaignRepository.cancerTypes) { c, l, t ->
            Triple(c, l, t.flatMap { it.exams }.associate { it.id to it.name })
        },
        combine(recordRepository.records, authRepository.currentUser) { r, u -> r to u },
        workContext.state,
        syncRepository.status,
        ui,
    ) { (campaigns, lastCatalog, examNames), (records, user), context, sync, ui ->
        val today = context.today
        val now = TrustedClock.now()
        val selected = context.selected
        val saved = records.filter { it.status == RecordStatus.SAVED }
        val (upcoming, current) = campaigns.partition { c ->
            val start = c.startDate ?: c.activities.minOfOrNull { it.startDate }
            start != null && !start.startsWith("0000") && start > today
        }
        val minis = current.filter { it.isOpenAt(now) }.map { c -> c.toMini(today, selected?.activity?.id, examNames) }
        val active = selected?.let { s ->
            val here = saved.filter { it.activityId == s.activity.id && localDate(it.createdAt) == today }
            ActiveUi(
                activityId = s.activity.id,
                campaignId = s.campaign.id,
                campaign = s.campaign.name,
                activity = listOfNotNull(activityLabel(s.activity).substringBefore(" · "), s.activity.healthFacility ?: s.activity.place).joinToString(" · "),
                today = here.size,
                mine = here.count { it.userId == user?.id },
                outOfDate = context.outOfDate,
            )
        }
        val lastSync = listOfNotNull(sync.lastPushAt, sync.lastCatalogAt, lastCatalog).maxOrNull()
        HomeState(
            loading = false,
            firstName = user?.name?.substringBefore(' ').orEmpty(),
            date = LocalDate.parse(today).format(DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", Spanish)).replaceFirstChar { it.uppercase() },
            online = sync.online,
            pending = sync.pending,
            problems = sync.problems,
            sending = ui.sending || sync.syncing,
            lastSync = lastSync?.let { relative(it, today) },
            neverSynced = lastCatalog == null && campaigns.isEmpty(),
            downloading = ui.downloading,
            refreshing = ui.refreshing,
            active = active,
            campaigns = minis.toImmutableList(),
            upcoming = upcoming.sortedBy { it.startDate }.map { c ->
                val start = LocalDate.parse(c.startDate ?: c.activities.minOf { it.startDate })
                UpcomingUi(
                    c.id,
                    c.name,
                    listOfNotNull(c.territory.district.ifBlank { null }, dateRangeLong(c)).joinToString(" · "),
                    start.dayOfMonth.toString(),
                    start.format(DateTimeFormatter.ofPattern("MMM", Spanish)).uppercase().take(3),
                )
            }.toImmutableList(),
            drafts = records.filter { it.userId == user?.id && it.status == RecordStatus.DRAFT && (it.dni.isNotBlank() || it.fullName.isNotBlank()) }
                .sortedByDescending { it.updatedAt }
                .map { DraftUi(it.id, it.activityId.orEmpty(), it.fullName.ifBlank { it.documentLabel.orEmpty() }) }
                .toImmutableList(),
            sheet = ui.sheet?.let { id -> minis.firstOrNull { it.id == id } },
            chosen = ui.chosen,
            message = ui.message,
        )
    }.onEach { toSave.value = it }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), lastShown ?: HomeState())

    init {
        // Se guarda un momento después del último cambio, no en cada emisión.
        toSave.filterNotNull()
            .debounce(1_000)
            .onEach { snapshots.write(SNAPSHOT, SnapshotJson.encodeToString(HomeSnapshot.of(it, TrustedClock.today()))) }
            .launchIn(viewModelScope)
    }

    private fun Campaign.toMini(today: String, selected: String?, examNames: Map<String, String>): CampaignMiniUi {
        val todays = listOf(this).activitiesOn(today).map { it.activity }
        val next = activities.filter { it.registersParticipants && it.startDate > today }.minByOrNull { it.startDate }
        val first = todays.firstOrNull()
        val includes = buildList {
            val a = todays.firstOrNull() ?: activities.firstOrNull()
            if (a != null) {
                if (a.requiresConsent) add("Consentimiento")
                a.examIds.forEach { add(examNames[it] ?: it) }
                if (a.surveyIds.isNotEmpty()) add("Encuesta")
            }
            if (groupTestMax != null) add("Test grupal")
        }
        return CampaignMiniUi(
            id = id,
            name = name,
            where = listOf(territory.district, territory.region).filter { it.isNotBlank() }.joinToString(", "),
            line = when {
                todays.size > 1 -> "Hoy: ${todays.size} actividades"
                first != null -> "Hoy: ${activityLabel(first)}"
                next != null -> "Sin actividad hoy · próxima: ${shortWeekday(next.startDate)}"
                else -> "Sin actividades próximas"
            },
            today = todays.map { a ->
                ActivityOptionUi(a.id, listOfNotNull("Día ${a.day}", a.healthFacility ?: a.place).joinToString(" · "), listOfNotNull("Hoy", a.place.takeIf { a.healthFacility != null }).joinToString(", "))
            }.toImmutableList(),
            nextDate = next?.let { longDay(it.startDate) },
            active = todays.any { it.id == selected },
            includes = includes.distinct().toImmutableList(),
        )
    }

    fun onAction(action: HomeAction) {
        when (action) {
            is HomeAction.OnOpenActivate -> {
                val mini = state.value.campaigns.firstOrNull { it.id == action.campaignId }
                val preselect = state.value.active?.activityId?.takeIf { id -> mini?.today?.any { it.id == id } == true }
                    ?: mini?.today?.singleOrNull()?.id
                ui.update { it.copy(sheet = action.campaignId, chosen = preselect) }
            }
            is HomeAction.OnChoose -> ui.update { it.copy(chosen = action.activityId) }
            HomeAction.OnActivateAndRegister -> activate(register = true)
            HomeAction.OnActivateOnly -> activate(register = false)
            HomeAction.OnCloseSheet -> ui.update { it.copy(sheet = null) }
            HomeAction.OnRegister -> state.value.active?.let { send(HomeEvent.StartRegistration(it.activityId)) }
            HomeAction.OnSendNow -> sendNow()
            HomeAction.OnDownload -> download()
            HomeAction.OnRefresh -> refresh()
            is HomeAction.OnResumeDraft -> send(HomeEvent.StartRegistration(action.draft.activityId, action.draft.recordId))
            HomeAction.OnMessageShown -> ui.update { it.copy(message = null) }
        }
    }

    private fun activate(register: Boolean) {
        val id = ui.value.chosen ?: return
        viewModelScope.launch {
            workContext.choose(id)
            ui.update { it.copy(sheet = null) }
            if (register) _events.send(HomeEvent.StartRegistration(id))
        }
    }

    private fun sendNow() {
        if (ui.value.sending) return
        viewModelScope.launch {
            ui.update { it.copy(sending = true) }
            val result = syncRepository.pushPending()
            ui.update { it.copy(sending = false, message = (result as? Result.Failure)?.error?.toUiText()) }
        }
    }

    private fun download() {
        if (ui.value.downloading) return
        if (!connectivity.isOnlineNow()) {
            ui.update { it.copy(message = UiText.Dynamic("Necesitas conexión para descargar las campañas.")) }
            return
        }
        viewModelScope.launch {
            ui.update { it.copy(downloading = true) }
            val result = syncRepository.syncAll()
            ui.update { it.copy(downloading = false, message = (result as? Result.Failure)?.error?.toUiText()) }
        }
    }

    private fun refresh() {
        if (ui.value.refreshing) return
        if (!connectivity.isOnlineNow()) {
            ui.update { it.copy(message = UiText.Dynamic("Sin conexión. Ves lo último guardado en el teléfono.")) }
            return
        }
        viewModelScope.launch {
            ui.update { it.copy(refreshing = true) }
            val started = TrustedClock.now()
            val result = syncRepository.syncAll()
            // Si responde muy rápido, el indicador igual se ve un momento: confirma que se actualizó.
            val elapsed = (TrustedClock.now() - started).inWholeMilliseconds
            if (elapsed < MIN_REFRESH_MS) delay(MIN_REFRESH_MS - elapsed)
            ui.update { it.copy(refreshing = false, message = (result as? Result.Failure)?.error?.toUiText()) }
        }
    }

    private fun send(event: HomeEvent) {
        viewModelScope.launch { _events.send(event) }
    }
}

private fun shortWeekday(date: String): String =
    runCatching { LocalDate.parse(date).format(DateTimeFormatter.ofPattern("EEE d MMM", Spanish)).replace(".", "") }.getOrDefault(date)

private fun longDay(date: String): String =
    runCatching { LocalDate.parse(date).format(DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", Spanish)) }.getOrDefault(date)

private fun dateRangeLong(c: Campaign): String? {
    val start = c.startDate ?: c.activities.minOfOrNull { it.startDate } ?: return null
    val end = c.endDate ?: c.activities.maxOfOrNull { it.endDate } ?: start
    return runCatching {
        val s = LocalDate.parse(start)
        val e = LocalDate.parse(end)
        val month = DateTimeFormatter.ofPattern("MMMM", Spanish)
        if (s == e) "${s.dayOfMonth} de ${s.format(month)}"
        else if (s.month == e.month) "del ${s.dayOfMonth} al ${e.dayOfMonth} de ${e.format(month)}"
        else "del ${s.dayOfMonth} de ${s.format(month)} al ${e.dayOfMonth} de ${e.format(month)}"
    }.getOrNull()
}

/** «hoy, 7:58», «ayer, 18:40» o «12 dic, 9:05». */
internal fun relative(instant: Instant, today: String): String {
    val local = java.time.Instant.ofEpochMilli(instant.toEpochMilliseconds()).atZone(java.time.ZoneId.systemDefault())
    val time = local.format(DateTimeFormatter.ofPattern("H:mm"))
    val day = local.toLocalDate().toString()
    return when (day) {
        today -> "hoy, $time"
        plusDays(today, -1) -> "ayer, $time"
        else -> "${local.format(DateTimeFormatter.ofPattern("d MMM", Spanish)).replace(".", "")}, $time"
    }
}
