package pe.fpc.campanas.feature.campaigns.sync

import pe.fpc.campanas.core.data.time.TrustedClock
import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.SyncStatus
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SyncState
import pe.fpc.campanas.core.model.activitiesBetween
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.missing
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.core.ui.toUiText
import pe.fpc.campanas.feature.campaigns.R
import pe.fpc.campanas.feature.campaigns.localDate
import pe.fpc.campanas.feature.campaigns.plusDays
import pe.fpc.campanas.feature.campaigns.today
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours

@Immutable
data class ProblemUi(val recordId: String, val name: String, val code: String?, val conflict: Boolean)

@Immutable
data class PendingUi(val recordId: String, val name: String)

@Immutable
data class SyncScreenState(
    val status: SyncStatus = SyncStatus(),
    val problems: ImmutableList<ProblemUi> = persistentListOf(),
    val pending: ImmutableList<PendingUi> = persistentListOf(),
    /** Algo lleva más de 24 h sin enviarse (FM-74). */
    val stale: Boolean = false,
    val message: UiText? = null,
)

/** Envíos (M-60): qué falta enviar y por qué. Nunca interrumpe el registro. */
class SyncViewModel(
    private val records: RecordRepository,
    private val syncRepository: SyncRepository,
    private val auth: AuthRepository,
    private val clock: Clock = TrustedClock,
) : ViewModel() {

    private val message = MutableStateFlow<UiText?>(null)

    val state: StateFlow<SyncScreenState> = combine(
        records.records,
        auth.currentUser,
        syncRepository.status,
        message,
    ) { all, user, status, message ->
        val saved = all.filter { it.status == RecordStatus.SAVED }
        val problems = saved.filter { it.conflict != null || it.syncState == SyncState.FAILED }
        val pending = saved.filter { r ->
            r !in problems && ((!r.uploaded && r.userId == user?.id) || r.dirtySections.isNotEmpty() ||
                (r.userId == user?.id && r.syncState != SyncState.SYNCED))
        }
        SyncScreenState(
            status = status,
            problems = problems.map { ProblemUi(it.id, it.fullName, it.syncError, it.conflict != null) }.toImmutableList(),
            pending = pending.map { PendingUi(it.id, it.fullName) }.toImmutableList(),
            stale = status.oldestPendingAt?.let { clock.now() - it > 24.hours } ?: false,
            message = message,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SyncScreenState())

    fun sendNow() {
        viewModelScope.launch {
            val result = syncRepository.syncAll()
            message.value = if (result is Result.Failure) result.error.toUiText() else UiText.Resource(R.string.sync_done)
        }
    }

    fun retry(recordId: String) {
        viewModelScope.launch {
            records.retry(recordId)
            syncRepository.requestPush()
        }
    }

    /** La sesión venció: se vuelve a ingresar. Lo pendiente propio se conserva. */
    fun relogin() {
        viewModelScope.launch { auth.logout() }
    }

    fun onMessageShown() = message.update { null }
}

@Immutable
data class DaySummaryState(
    val loading: Boolean = true,
    /** 0 = hoy, 1 = ayer… */
    val daysAgo: Int = 0,
    val registered: Int = 0,
    val refused: Int = 0,
    val findings: Int = 0,
    val withMissing: ImmutableList<PendingUi> = persistentListOf(),
    val failed: ImmutableList<PendingUi> = persistentListOf(),
    val status: SyncStatus = SyncStatus(),
)

/** Resumen del día (M-13): cómo me fue y si ya se envió todo. No cierra nada. */
class DaySummaryViewModel(
    recordRepository: RecordRepository,
    campaignRepository: CampaignRepository,
    authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
) : ViewModel() {

    private val daysAgo = MutableStateFlow(0)

    val state: StateFlow<DaySummaryState> = combine(
        recordRepository.records,
        combine(campaignRepository.campaigns, campaignRepository.surveys) { c, s -> c to s },
        authRepository.currentUser,
        syncRepository.status,
        daysAgo,
    ) { all, (campaigns, surveys), user, status, ago ->
        val day = plusDays(today(), -ago.toLong())
        val mine = all.filter { it.status == RecordStatus.SAVED && it.userId == user?.id && localDate(it.createdAt) == day }
        val withMissing = mine.filter { r ->
            val activity = campaigns.findActivity(r.activityId)?.activity
            val questions = surveys.filter { activity != null && it.id in activity.surveyIds }.flatMap { s -> s.questions.map { it.id } }
            r.missing(activity, questions).isNotEmpty()
        }
        DaySummaryState(
            loading = false,
            daysAgo = ago,
            registered = mine.size,
            refused = mine.count { it.refused },
            findings = mine.count { it.hasFinding },
            withMissing = withMissing.map { PendingUi(it.id, it.fullName) }.toImmutableList(),
            failed = mine.filter { it.syncState == SyncState.FAILED || it.conflict != null }
                .map { PendingUi(it.id, it.fullName) }.toImmutableList(),
            status = status,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), DaySummaryState())

    fun selectDay(ago: Int) {
        daysAgo.value = ago.coerceIn(0, 6)
    }

    fun sendNow() = syncRepository.requestPush()
}

@Immutable
data class ReadinessUi(
    val campaigns: Int = 0,
    val nextActivities: Int = 0,
    val participants: Int = 0,
    val surveys: Int = 0,
    val consentTemplates: Int = 0,
    val pending: Int = 0,
)

@Immutable
data class AccountState(
    val user: User? = null,
    val status: SyncStatus = SyncStatus(),
    val readiness: ReadinessUi = ReadinessUi(),
    val freeMb: Long = 0,
    val updating: Boolean = false,
    val message: UiText? = null,
    val confirmLogout: Boolean = false,
    val accessUntil: kotlin.time.Instant? = null,
)

/** Cuenta (M-70) y «Listo para salir» (M-71): ¿puedo irme a zona sin señal? */
class AccountViewModel(
    campaignRepository: CampaignRepository,
    private val records: RecordRepository,
    private val syncRepository: SyncRepository,
    private val auth: AuthRepository,
) : ViewModel() {

    private val ui = MutableStateFlow(AccountState())

    val state: StateFlow<AccountState> = combine(
        combine(campaignRepository.campaigns, campaignRepository.surveys, campaignRepository.consentTemplates) { c, s, t -> Triple(c, s, t) },
        records.records,
        combine(auth.currentUser, auth.accessUntil) { u, a -> u to a },
        syncRepository.status,
        ui,
    ) { (campaigns, surveys, templates), all, (user, until), status, ui ->
        val today = today()
        ui.copy(
            user = user,
            accessUntil = until,
            status = status,
            readiness = ReadinessUi(
                campaigns = campaigns.size,
                nextActivities = campaigns.activitiesBetween(today, plusDays(today, 7)).size,
                participants = all.count { it.status == RecordStatus.SAVED },
                surveys = surveys.size,
                consentTemplates = templates.size,
                pending = status.pending + status.problems,
            ),
            freeMb = records.freeStorageBytes() / (1024 * 1024),
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AccountState())

    fun updateAll() {
        if (ui.value.updating) return
        viewModelScope.launch {
            ui.update { it.copy(updating = true) }
            val result = syncRepository.syncAll()
            ui.update {
                it.copy(
                    updating = false,
                    message = if (result is Result.Failure) result.error.toUiText() else UiText.Resource(R.string.account_updated),
                )
            }
        }
    }

    fun askLogout(show: Boolean) = ui.update { it.copy(confirmLogout = show) }

    fun logout() {
        ui.update { it.copy(confirmLogout = false) }
        viewModelScope.launch { auth.logout() }
    }

    fun onMessageShown() = ui.update { it.copy(message = null) }
}
