package pe.fpc.campanas.feature.records

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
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
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.WorkContextRepository
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Campaign
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.Survey
import pe.fpc.campanas.core.model.findActivity
import pe.fpc.campanas.core.model.missing
import pe.fpc.campanas.core.model.scoreOf
import pe.fpc.campanas.core.model.searchKey
import java.time.Instant as JavaInstant
import java.time.LocalDate
import java.time.ZoneId

/** Estado de la ficha para filtrar (puede marcar varios). */
enum class StatusFilter(val label: String) {
    UNSENT("Por enviar"),
    MISSING("Le faltan datos"),
    RESULTS("Resultado pendiente"),
    FINDING("Con hallazgo"),
    REFUSED("No aceptó"),
}

enum class DateFilter(val label: String) { ANY("Cualquier fecha"), TODAY("Hoy"), WEEK("Últimos 7 días"), MONTH("Últimos 30 días") }

enum class ByFilter(val label: String) { ANY("Cualquiera"), ME("Solo yo") }

enum class FilterKind { CAMPAIGN, STATUS, DATE, BY }

@Immutable
data class Filters(
    /** `null` = todas las campañas. */
    val campaignId: String? = null,
    val status: Set<StatusFilter> = emptySet(),
    val date: DateFilter = DateFilter.ANY,
    val by: ByFilter = ByFilter.ANY,
) {
    fun isSet(kind: FilterKind): Boolean = when (kind) {
        FilterKind.CAMPAIGN -> campaignId != null
        FilterKind.STATUS -> status.isNotEmpty()
        FilterKind.DATE -> date != DateFilter.ANY
        FilterKind.BY -> by != ByFilter.ANY
    }
}

@Immutable
data class ParticipantUi(
    val id: String,
    val name: String,
    /** «DNI 45871236 · 34 años» */
    val meta: String,
    /** «Mama y cuello uterino · hoy · tuyo» */
    val detail: String,
    val tags: ImmutableList<StatusFilter>,
    val missingPhone: Boolean,
)

@Immutable
data class CampaignOption(val id: String?, val name: String)

@Immutable
data class ParticipantsState(
    val loading: Boolean = true,
    /** Lista de una sola campaña (se entra desde Campañas). */
    val fixedCampaign: CampaignOption? = null,
    val filters: Filters = Filters(),
    val campaigns: ImmutableList<CampaignOption> = persistentListOf(),
    val items: ImmutableList<ParticipantUi> = persistentListOf(),
    /** Total sin filtros ni búsqueda. */
    val total: Int = 0,
    val campaignCount: Int = 0,
    val query: String = "",
    /** Documento completo buscado sin resultados: se ofrece registrar a esa persona. */
    val notFoundDocument: String? = null,
    val canRegister: Boolean = false,
    /** Hoja abierta y su borrador. */
    val sheet: FilterKind? = null,
    val draft: Filters = Filters(),
    /** Cuántos quedarían con el borrador, por opción de la hoja abierta. */
    val optionCounts: ImmutableMap<String, Int> = persistentMapOf(),
    val draftCount: Int = 0,
)

sealed interface ParticipantsAction {
    data class OnOpenFilter(val kind: FilterKind) : ParticipantsAction
    data class OnDraftCampaign(val id: String?) : ParticipantsAction
    data class OnDraftStatus(val status: StatusFilter) : ParticipantsAction
    data class OnDraftDate(val date: DateFilter) : ParticipantsAction
    data class OnDraftBy(val by: ByFilter) : ParticipantsAction
    data object OnResetDraft : ParticipantsAction
    data object OnApply : ParticipantsAction
    data object OnCloseSheet : ParticipantsAction
    data object OnClearAll : ParticipantsAction
    data class OnOpen(val recordId: String) : ParticipantsAction
    data object OnRegisterNotFound : ParticipantsAction
    data object OnRegister : ParticipantsAction
}

sealed interface ParticipantsEvent {
    data class Open(val recordId: String) : ParticipantsEvent
    data class Register(val activityId: String, val documentType: String?, val document: String?) : ParticipantsEvent
}

/**
 * Participantes (pantallas 31 a 34 y 43 a 46): todo el padrón, sin conexión, o el de una campaña.
 * Busca por documento o nombre; los filtros se eligen en hojas.
 */
class ParticipantsViewModel(
    private val fixedCampaignId: String?,
    recordRepository: RecordRepository,
    campaignRepository: CampaignRepository,
    authRepository: AuthRepository,
    private val workContext: WorkContextRepository,
) : ViewModel() {

    val query = TextFieldState()

    private val ui = MutableStateFlow(Ui())

    private data class Ui(val filters: Filters = Filters(), val sheet: FilterKind? = null, val draft: Filters = Filters())

    private val _events = Channel<ParticipantsEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    private data class Row(val record: BeneficiaryRecord, val missing: List<MissingItem>, val campaign: String)

    val state: StateFlow<ParticipantsState> = combine(
        combine(recordRepository.records, campaignRepository.campaigns, campaignRepository.surveys) { r, c, s -> Triple(r, c, s) },
        authRepository.currentUser,
        workContext.state,
        snapshotFlow { query.text.toString() },
        ui,
    ) { (records, campaigns, surveys), user, context, text, ui ->
        val userId = user?.id
        val saved = records.filter { it.status == RecordStatus.SAVED && (fixedCampaignId == null || it.campaignId == fixedCampaignId) }
        val names = campaigns.associate { it.id to it.name }
        val rows = saved.map { r -> Row(r, r.missing(campaigns.findActivity(r.activityId)?.activity, questionIds(campaigns, surveys, r)), names[r.campaignId].orEmpty()) }
        val key = searchKey(text.trim())
        val digits = key.isNotEmpty() && key.all { it.isDigit() }
        val searched = rows.filter { row ->
            key.isEmpty() || (if (digits) row.record.dni.startsWith(key) else searchKey(row.record.fullName).contains(key))
        }
        val today = LocalDate.parse(TrustedClock.today())
        fun matches(row: Row, f: Filters): Boolean {
            val r = row.record
            if (f.campaignId != null && r.campaignId != f.campaignId) return false
            if (f.status.isNotEmpty() && f.status.none { it in tagsOf(row) }) return false
            if (f.by == ByFilter.ME && r.userId != userId) return false
            val day = localDay(r)
            return when (f.date) {
                DateFilter.ANY -> true
                DateFilter.TODAY -> day == today
                DateFilter.WEEK -> !day.isBefore(today.minusDays(6))
                DateFilter.MONTH -> !day.isBefore(today.minusDays(29))
            }
        }
        val filtered = searched.filter { matches(it, ui.filters) }.sortedByDescending { it.record.updatedAt }
        val counts: Map<String, Int> = when (ui.sheet) {
            FilterKind.CAMPAIGN -> (listOf<String?>(null) + campaigns.map { it.id }).associate { id ->
                (id ?: "") to searched.count { matches(it, ui.draft.copy(campaignId = id)) }
            }
            FilterKind.STATUS -> StatusFilter.entries.associate { s -> s.name to searched.count { matches(it, ui.draft.copy(status = setOf(s))) } }
            FilterKind.DATE -> DateFilter.entries.associate { d -> d.name to searched.count { matches(it, ui.draft.copy(date = d)) } }
            FilterKind.BY -> ByFilter.entries.associate { b -> b.name to searched.count { matches(it, ui.draft.copy(by = b)) } }
            null -> emptyMap()
        }
        val fullDocument = digits && (key.length == 8 || key.length == 9)
        ParticipantsState(
            loading = false,
            fixedCampaign = fixedCampaignId?.let { CampaignOption(it, names[it].orEmpty()) },
            filters = ui.filters,
            campaigns = campaigns.map { CampaignOption(it.id, it.name) }.toImmutableList(),
            items = filtered.map { it.toUi(userId, today) }.toImmutableList(),
            total = saved.size,
            campaignCount = saved.map { it.campaignId }.distinct().size,
            query = text,
            notFoundDocument = key.takeIf { fullDocument && filtered.isEmpty() },
            canRegister = context.selected != null &&
                (fixedCampaignId == null || context.selected?.campaign?.id == fixedCampaignId),
            sheet = ui.sheet,
            draft = ui.draft,
            optionCounts = counts.toImmutableMap(),
            draftCount = searched.count { matches(it, ui.draft) },
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ParticipantsState())

    fun onAction(action: ParticipantsAction) {
        when (action) {
            is ParticipantsAction.OnOpenFilter -> ui.update { it.copy(sheet = action.kind, draft = it.filters) }
            is ParticipantsAction.OnDraftCampaign -> ui.update { it.copy(draft = it.draft.copy(campaignId = action.id)) }
            is ParticipantsAction.OnDraftStatus -> ui.update {
                val s = it.draft.status
                it.copy(draft = it.draft.copy(status = if (action.status in s) s - action.status else s + action.status))
            }
            is ParticipantsAction.OnDraftDate -> ui.update { it.copy(draft = it.draft.copy(date = action.date)) }
            is ParticipantsAction.OnDraftBy -> ui.update { it.copy(draft = it.draft.copy(by = action.by)) }
            ParticipantsAction.OnResetDraft -> ui.update {
                val d = it.draft
                it.copy(
                    draft = when (it.sheet) {
                        FilterKind.CAMPAIGN -> d.copy(campaignId = null)
                        FilterKind.STATUS -> d.copy(status = emptySet())
                        FilterKind.DATE -> d.copy(date = DateFilter.ANY)
                        FilterKind.BY -> d.copy(by = ByFilter.ANY)
                        null -> d
                    },
                )
            }
            ParticipantsAction.OnApply -> ui.update { it.copy(filters = it.draft, sheet = null) }
            ParticipantsAction.OnCloseSheet -> ui.update { it.copy(sheet = null) }
            ParticipantsAction.OnClearAll -> ui.update { Ui() }
            is ParticipantsAction.OnOpen -> viewModelScope.launch { _events.send(ParticipantsEvent.Open(action.recordId)) }
            ParticipantsAction.OnRegisterNotFound -> viewModelScope.launch {
                val document = state.value.notFoundDocument ?: return@launch
                val activity = workContext.state.first().selected?.activity?.id ?: return@launch
                val type = if (document.length == DocumentType.DNI.length) DocumentType.DNI else DocumentType.CE
                _events.send(ParticipantsEvent.Register(activity, type.name, document))
                query.setTextAndPlaceCursorAtEnd("")
            }
            ParticipantsAction.OnRegister -> viewModelScope.launch {
                val activity = workContext.state.first().selected?.activity?.id ?: return@launch
                _events.send(ParticipantsEvent.Register(activity, null, null))
            }
        }
    }

    private fun tagsOf(row: Row): List<StatusFilter> = buildList {
        val r = row.record
        if (r.hasLocalChanges) add(StatusFilter.UNSENT)
        if (r.hasFinding) add(StatusFilter.FINDING)
        if (r.refused) add(StatusFilter.REFUSED)
        if (MissingItem.RESULTS in row.missing) add(StatusFilter.RESULTS)
        if (row.missing.any { it != MissingItem.RESULTS }) add(StatusFilter.MISSING)
    }

    private fun Row.toUi(userId: String?, today: LocalDate): ParticipantUi {
        val r = record
        val day = localDay(r)
        val whenLabel = when {
            day == today -> "hoy"
            !day.isBefore(today.minusDays(6)) -> "esta semana"
            !day.isBefore(today.minusDays(29)) -> "este mes"
            else -> "hace más de un mes"
        }
        return ParticipantUi(
            id = r.id,
            name = r.fullName.ifBlank { "Sin nombre" },
            meta = listOfNotNull(r.documentLabel ?: "Sin documento", r.age?.let { "$it años" }).joinToString(" · "),
            detail = listOfNotNull(campaign.ifBlank { null }.takeIf { fixedCampaignId == null }, whenLabel, "tuyo".takeIf { r.userId == userId }).joinToString(" · "),
            tags = tagsOf(this).toImmutableList(),
            missingPhone = MissingItem.PHONE in missing,
        )
    }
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

internal fun localDay(r: BeneficiaryRecord): LocalDate =
    JavaInstant.ofEpochMilli(r.createdAt.toEpochMilliseconds()).atZone(ZoneId.systemDefault()).toLocalDate()

internal fun localDate(r: BeneficiaryRecord): String = localDay(r).toString()

internal fun shortName(name: String?): String? {
    val parts = name?.trim()?.split(Regex("\\s+"))?.filter { it.isNotBlank() } ?: return null
    if (parts.isEmpty()) return null
    return if (parts.size == 1) parts[0] else "${parts[0]} ${parts[1].first()}."
}
