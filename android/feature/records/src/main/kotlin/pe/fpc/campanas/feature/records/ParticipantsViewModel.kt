package pe.fpc.campanas.feature.records

import pe.fpc.campanas.core.data.time.TrustedClock
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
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
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.WorkContextRepository
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Campaign
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.Survey
import pe.fpc.campanas.core.model.scoreOf
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.missing
import pe.fpc.campanas.core.model.searchKey
import java.time.Instant as JavaInstant
import java.time.LocalDate
import java.time.ZoneId

enum class ParticipantFilter { ALL, MINE, TODAY, MISSING, PENDING_RESULTS, FINDING }

@Immutable
data class ParticipantUi(
    val id: String,
    val name: String,
    /** «DNI 45871236 · 34 años» */
    val meta: String,
    /** «Día 2 · Huancané · por Ana R.» */
    val detail: String,
    val hasFinding: Boolean,
    val missingPhone: Boolean,
    val missingCount: Int,
    val unsent: Boolean,
    val problem: Boolean,
    val refused: Boolean,
)

@Immutable
data class CampaignOption(val id: String?, val name: String)

@Immutable
data class ParticipantsState(
    val loading: Boolean = true,
    val filter: ParticipantFilter = ParticipantFilter.ALL,
    val campaignId: String? = null,
    val campaigns: ImmutableList<CampaignOption> = persistentListOf(),
    val items: ImmutableList<ParticipantUi> = persistentListOf(),
    val total: Int = 0,
    /** Documento completo buscado sin resultados: se ofrece registrar a esa persona. */
    val notFoundDocument: String? = null,
    val canRegister: Boolean = false,
    val rosterAt: kotlin.time.Instant? = null,
)

sealed interface ParticipantsAction {
    data class OnFilter(val filter: ParticipantFilter) : ParticipantsAction
    data class OnCampaign(val campaignId: String?) : ParticipantsAction
    data class OnOpen(val recordId: String) : ParticipantsAction
    data object OnRegisterNotFound : ParticipantsAction
}

sealed interface ParticipantsEvent {
    data class Open(val recordId: String) : ParticipantsEvent
    data class Register(val activityId: String, val documentType: String, val document: String) : ParticipantsEvent
}

/**
 * Participantes (M-30): todo el padrón de las campañas, sin conexión. Busca por documento o
 * nombre sin tildes ni mayúsculas.
 */
class ParticipantsViewModel(
    recordRepository: RecordRepository,
    campaignRepository: CampaignRepository,
    authRepository: AuthRepository,
    syncRepository: SyncRepository,
    private val workContext: WorkContextRepository,
) : ViewModel() {

    val query = TextFieldState()

    private val filter = MutableStateFlow(ParticipantFilter.ALL)
    /** `null` = sin elegir todavía (se usa la campaña del contexto). "" = todas. */
    private val campaignChoice = MutableStateFlow<String?>(null)

    private val _events = Channel<ParticipantsEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    private val catalog = combine(campaignRepository.campaigns, campaignRepository.surveys) { c, s -> c to s }

    val state: StateFlow<ParticipantsState> = combine(
        combine(recordRepository.records, catalog, authRepository.currentUser) { r, c, u -> Triple(r, c, u?.id) },
        combine(filter, campaignChoice, workContext.state) { f, c, w -> Triple(f, c, w) },
        snapshotFlow { query.text.toString() },
        syncRepository.status,
    ) { (records, catalog, userId), (filter, choice, context), text, sync ->
        val (campaigns, surveys) = catalog
        val campaignId = when (choice) {
            null -> context.selected?.campaign?.id
            "" -> null
            else -> choice
        }
        val today = TrustedClock.today()
        val saved = records.filter { it.status == RecordStatus.SAVED && (campaignId == null || it.campaignId == campaignId) }
        val key = searchKey(text.trim())
        val digits = key.all { it.isDigit() } && key.isNotEmpty()
        val items = saved.asSequence()
            .filter { r ->
                key.isEmpty() || (if (digits) r.dni.startsWith(key) else searchKey(r.fullName).contains(key))
            }
            .map { r -> r to r.missing(campaigns.findActivity(r.activityId)?.activity, questionIds(campaigns, surveys, r)) }
            .filter { (r, missing) ->
                when (filter) {
                    ParticipantFilter.ALL -> true
                    ParticipantFilter.MINE -> r.userId == userId
                    ParticipantFilter.TODAY -> localDate(r) == today
                    ParticipantFilter.MISSING -> missing.isNotEmpty()
                    ParticipantFilter.PENDING_RESULTS -> MissingItem.RESULTS in missing
                    ParticipantFilter.FINDING -> r.hasFinding
                }
            }
            .sortedByDescending { it.first.updatedAt }
            .map { (r, missing) -> r.toUi(campaigns, missing) }
            .toList()
        val fullDocument = digits && (key.length == 8 || key.length == 9)
        ParticipantsState(
            loading = false,
            filter = filter,
            campaignId = campaignId,
            campaigns = (listOf(CampaignOption(null, "")) + campaigns.map { CampaignOption(it.id, it.name) }).toImmutableList(),
            items = items.toImmutableList(),
            total = saved.size,
            notFoundDocument = key.takeIf { fullDocument && items.isEmpty() },
            canRegister = context.selected != null,
            rosterAt = sync.lastRosterAt,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ParticipantsState())

    fun onAction(action: ParticipantsAction) {
        when (action) {
            is ParticipantsAction.OnFilter -> filter.value = action.filter
            is ParticipantsAction.OnCampaign -> campaignChoice.value = action.campaignId ?: ""
            is ParticipantsAction.OnOpen -> viewModelScope.launch { _events.send(ParticipantsEvent.Open(action.recordId)) }
            ParticipantsAction.OnRegisterNotFound -> viewModelScope.launch {
                val document = state.value.notFoundDocument ?: return@launch
                val activity = workContextActivity() ?: return@launch
                val type = if (document.length == DocumentType.DNI.length) DocumentType.DNI else DocumentType.CE
                _events.send(ParticipantsEvent.Register(activity, type.name, document))
                query.setTextAndPlaceCursorAtEnd("")
            }
        }
    }

    private suspend fun workContextActivity(): String? = workContext.state.first().selected?.activity?.id
}

internal fun questionIds(campaigns: List<Campaign>, surveys: List<Survey>, r: BeneficiaryRecord): List<String> {
    val activity = campaigns.findActivity(r.activityId)?.activity ?: return emptyList()
    val all = surveys.filter { it.id in activity.surveyIds }.flatMap { s -> s.questions.map { it.id } }
    // Con sorteo, solo cuentan las preguntas que le tocaron.
    return if (r.surveyQuestionIds.isEmpty()) all else all.filter { it in r.surveyQuestionIds }
}

/** Puntaje de la encuesta de la ficha, o `null` si la encuesta no puntúa. */
internal fun surveyScore(campaigns: List<Campaign>, surveys: List<Survey>, r: BeneficiaryRecord): Pair<Int, Int>? {
    val activity = campaigns.findActivity(r.activityId)?.activity ?: return null
    val own = surveys.filter { it.id in activity.surveyIds }
    if (own.none { it.hasScore }) return null
    val questions = own.flatMap { it.questions }.filter { r.surveyQuestionIds.isEmpty() || it.id in r.surveyQuestionIds }
    return scoreOf(questions, r.surveyAnswers)
}

internal fun localDate(r: BeneficiaryRecord): String =
    JavaInstant.ofEpochMilli(r.createdAt.toEpochMilliseconds()).atZone(ZoneId.systemDefault()).toLocalDate().toString()

internal fun shortName(name: String?): String? {
    val parts = name?.trim()?.split(Regex("\\s+"))?.filter { it.isNotBlank() } ?: return null
    if (parts.isEmpty()) return null
    return if (parts.size == 1) parts[0] else "${parts[0]} ${parts[1].first()}."
}

private fun BeneficiaryRecord.toUi(campaigns: List<Campaign>, missing: List<MissingItem>): ParticipantUi {
    val ctx = campaigns.findActivity(activityId)
    return ParticipantUi(
        id = id,
        name = fullName.ifBlank { "—" },
        meta = listOfNotNull("${documentType.name} $dni", age?.let { "$it años" }).joinToString(" · "),
        detail = listOfNotNull(
            ctx?.activity?.let { "Día ${it.day} · ${it.place}" },
            shortName(registeredByName)?.let { "por $it" },
        ).joinToString(" · "),
        hasFinding = hasFinding,
        missingPhone = MissingItem.PHONE in missing,
        missingCount = missing.size,
        unsent = hasLocalChanges,
        problem = conflict != null || syncError != null,
        refused = refused,
    )
}
