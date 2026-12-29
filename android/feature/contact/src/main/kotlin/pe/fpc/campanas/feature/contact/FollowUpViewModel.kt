package pe.fpc.campanas.feature.contact

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.ImmutableMap
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.persistentMapOf
import kotlinx.collections.immutable.toImmutableList
import kotlinx.collections.immutable.toImmutableMap
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.model.FindingStage
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.ScreeningResult
import kotlin.time.Instant

@Immutable
data class FindingRowUi(
    val exam: String,
    val result: ScreeningResult,
    val stage: FindingStage,
    val stageAt: Instant?,
    val closureReason: String?,
)

@Immutable
data class FollowUpUi(
    val recordId: String,
    val name: String,
    val meta: String,
    val rows: ImmutableList<FindingRowUi>,
    /** SEPA intentó y no pudo hablar con ella: puede que el celular esté mal. */
    val unreachableAttempts: Int?,
)

@Immutable
data class FollowUpState(
    val loading: Boolean = true,
    val stage: FindingStage? = null,
    val counts: ImmutableMap<FindingStage, Int> = persistentMapOf(),
    val showAll: Boolean = false,
    val items: ImmutableList<FollowUpUi> = persistentListOf(),
    val rosterAt: Instant? = null,
)

sealed interface FollowUpAction {
    data class OnStage(val stage: FindingStage?) : FollowUpAction
    data object OnToggleAll : FollowUpAction
    data class OnOpen(val recordId: String) : FollowUpAction
    data class OnCheckPhone(val recordId: String) : FollowUpAction
}

sealed interface FollowUpEvent {
    data class Open(val recordId: String) : FollowUpEvent
    data class EditContact(val recordId: String) : FollowUpEvent
}

/**
 * Seguimiento (M-40): qué pasó con los casos con hallazgo. Solo lectura: lo que hace SEPA lo
 * hace SEPA. La única acción es revisar el celular cuando no la pudieron contactar.
 */
class FollowUpViewModel(
    recordRepository: RecordRepository,
    campaignRepository: CampaignRepository,
    authRepository: AuthRepository,
    syncRepository: SyncRepository,
) : ViewModel() {

    private val stage = MutableStateFlow<FindingStage?>(null)
    private val showAll = MutableStateFlow(false)

    private val _events = Channel<FollowUpEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    val state: StateFlow<FollowUpState> = combine(
        recordRepository.records,
        campaignRepository.cancerTypes,
        authRepository.currentUser,
        combine(stage, showAll) { s, a -> s to a },
        syncRepository.status,
    ) { records, cancerTypes, user, (stage, all), sync ->
        val names = cancerTypes.flatMap { it.exams }.associate { it.id to it.name }
        val cases = records.filter {
            it.status == RecordStatus.SAVED && it.findings.isNotEmpty() && (all || it.userId == user?.id)
        }
        val counts = FindingStage.entries.associateWith { s -> cases.count { r -> r.findings.any { it.stage == s } } }
        val items = cases
            .filter { r -> stage == null || r.findings.any { it.stage == stage } }
            .sortedWith(compareByDescending<pe.fpc.campanas.core.model.BeneficiaryRecord> { r -> r.findings.any { it.unreachable } }.thenByDescending { it.updatedAt })
            .map { r ->
                FollowUpUi(
                    recordId = r.id,
                    name = r.fullName,
                    meta = r.documentLabel ?: "Sin documento",
                    rows = r.findings.map { f ->
                        FindingRowUi(names[f.examId] ?: f.examId, f.result, f.stage, f.stageAt, f.closureReason)
                    }.toImmutableList(),
                    unreachableAttempts = r.findings.filter { it.unreachable }.maxOfOrNull { it.contactAttempts },
                )
            }
        FollowUpState(
            loading = false,
            stage = stage,
            counts = counts.toImmutableMap(),
            showAll = all,
            items = items.toImmutableList(),
            rosterAt = sync.lastRosterAt,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), FollowUpState())

    fun onAction(action: FollowUpAction) {
        when (action) {
            is FollowUpAction.OnStage -> stage.value = if (stage.value == action.stage) null else action.stage
            FollowUpAction.OnToggleAll -> showAll.value = !showAll.value
            is FollowUpAction.OnOpen -> viewModelScope.launch { _events.send(FollowUpEvent.Open(action.recordId)) }
            is FollowUpAction.OnCheckPhone -> viewModelScope.launch { _events.send(FollowUpEvent.EditContact(action.recordId)) }
        }
    }
}
