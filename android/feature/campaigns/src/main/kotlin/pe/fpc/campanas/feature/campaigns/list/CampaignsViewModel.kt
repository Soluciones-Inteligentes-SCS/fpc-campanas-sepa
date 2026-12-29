package pe.fpc.campanas.feature.campaigns.list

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
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.WorkContextRepository
import pe.fpc.campanas.core.model.Activity
import pe.fpc.campanas.core.model.ConsentTemplate
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.SignerRole
import pe.fpc.campanas.core.model.UserRole
import pe.fpc.campanas.feature.campaigns.activityLabel
import pe.fpc.campanas.feature.campaigns.dateRange
import pe.fpc.campanas.feature.campaigns.today
import kotlin.time.Instant

@Immutable
data class CampaignCardUi(
    val id: String,
    val name: String,
    val type: String,
    val dates: String,
    val region: String,
    /** «Hoy: Día 2 · Huancané» */
    val todayActivity: String?,
    val participants: Int,
    val mine: Int,
)

@Immutable
data class CampaignsState(
    val loading: Boolean = true,
    val current: ImmutableList<CampaignCardUi> = persistentListOf(),
    val upcoming: ImmutableList<CampaignCardUi> = persistentListOf(),
    val lastSyncAt: Instant? = null,
)

/** Campañas (M-20): en curso y próximas. Solo informa; registrar empieza desde una actividad. */
class CampaignsViewModel(
    campaignRepository: CampaignRepository,
    recordRepository: RecordRepository,
    authRepository: AuthRepository,
) : ViewModel() {

    val state: StateFlow<CampaignsState> = combine(
        campaignRepository.campaigns,
        recordRepository.records,
        authRepository.currentUser,
        campaignRepository.lastSyncAt,
    ) { campaigns, records, user, lastSync ->
        val today = today()
        val saved = records.filter { it.status == RecordStatus.SAVED }
        val cards = campaigns.map { c ->
            val mine = saved.filter { it.campaignId == c.id }
            CampaignCardUi(
                id = c.id,
                name = c.name,
                type = c.type,
                dates = dateRange(c.startDate ?: c.activities.minOfOrNull { it.startDate }, c.endDate ?: c.activities.maxOfOrNull { it.endDate }),
                region = listOf(c.territory.district, c.territory.region).filter { it.isNotBlank() }.joinToString(", "),
                todayActivity = c.activities.firstOrNull { it.registersParticipants && it.isOn(today) }?.let(::activityLabel),
                participants = mine.size,
                mine = mine.count { it.userId == user?.id },
            )
        }
        val (upcoming, current) = campaigns.zip(cards).partition { (c, _) ->
            val start = c.startDate ?: c.activities.minOfOrNull { it.startDate }
            start != null && !start.startsWith("0000") && start > today
        }
        CampaignsState(
            loading = false,
            current = current.map { it.second }.toImmutableList(),
            upcoming = upcoming.sortedBy { it.first.startDate }.map { it.second }.toImmutableList(),
            lastSyncAt = lastSync,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CampaignsState())
}

@Immutable
data class ActivityUi(
    val id: String,
    val label: String,
    val dates: String,
    val place: String,
    val facility: String?,
    val isToday: Boolean,
    val registers: Boolean,
    /** Pruebas con su tipo de cáncer: (nombre, tipo, color). */
    val exams: ImmutableList<Triple<String, String, Long?>>,
    val surveys: ImmutableList<String>,
    val requiresConsent: Boolean,
    val acceptsResults: Boolean,
    val hasScreening: Boolean,
    val participants: Int,
    val mine: Int,
    val findings: Int,
    val selected: Boolean,
)

@Immutable
data class CampaignDetailState(
    val loading: Boolean = true,
    val name: String = "",
    val type: String = "",
    val costCenter: String = "",
    val dates: String = "",
    val activities: ImmutableList<ActivityUi> = persistentListOf(),
    val consentPlain: String? = null,
    /** Código de la campaña para compartir con el equipo (solo coordinador o administrador). */
    val accessCode: String? = null,
)

sealed interface CampaignDetailEvent {
    data class StartRegistration(val activityId: String) : CampaignDetailEvent
}

/** Campaña (M-21): qué se hace en cada actividad y cómo vamos. */
class CampaignDetailViewModel(
    private val campaignId: String,
    campaignRepository: CampaignRepository,
    recordRepository: RecordRepository,
    authRepository: AuthRepository,
    private val workContext: WorkContextRepository,
) : ViewModel() {

    private val _events = Channel<CampaignDetailEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    val state: StateFlow<CampaignDetailState> = combine(
        combine(campaignRepository.campaigns, campaignRepository.cancerTypes, campaignRepository.surveys) { c, t, s -> Triple(c, t, s) },
        campaignRepository.consentTemplates,
        recordRepository.records,
        authRepository.currentUser,
        workContext.state,
    ) { (campaigns, cancerTypes, surveys), templates, records, user, context ->
        val campaign = campaigns.firstOrNull { it.id == campaignId } ?: return@combine CampaignDetailState(loading = false)
        val today = today()
        val types = cancerTypes.associateBy { it.id }
        val surveyNames = surveys.associate { it.id to it.name }
        val saved = records.filter { it.status == RecordStatus.SAVED && it.campaignId == campaignId }
        CampaignDetailState(
            loading = false,
            name = campaign.name,
            type = campaign.type,
            costCenter = "${campaign.costCenter.code} · ${campaign.costCenter.name}",
            dates = dateRange(campaign.startDate, campaign.endDate),
            activities = campaign.activities.sortedBy { it.startDate }.map { a ->
                activityUi(a, today, types, surveyNames, saved.filter { it.activityId == a.id }, user?.id, context.selected?.activity?.id)
            }.toImmutableList(),
            consentPlain = consentPlain(templates),
            accessCode = campaign.accessCode?.takeIf { user?.role != UserRole.PROMOTER },
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CampaignDetailState())

    fun onRegisterHere(activityId: String) {
        viewModelScope.launch {
            workContext.choose(activityId)
            _events.send(CampaignDetailEvent.StartRegistration(activityId))
        }
    }
}

private fun consentPlain(templates: List<ConsentTemplate>): String? =
    templates.firstOrNull { it.role == SignerRole.SELF }?.plainText
        ?.replace("{nombre}", "…")?.replace("{dni}", "…")?.replace("{tutor}", "…")?.replace("{menor}", "…")

private fun activityUi(
    a: Activity,
    today: String,
    types: Map<String, pe.fpc.campanas.core.model.CancerType>,
    surveyNames: Map<String, String>,
    records: List<pe.fpc.campanas.core.model.BeneficiaryRecord>,
    userId: String?,
    selectedId: String?,
) = ActivityUi(
    id = a.id,
    label = activityLabel(a),
    dates = dateRange(a.startDate, a.endDate),
    place = listOfNotNull(a.territory.district, a.territory.populatedCenter).filter { it.isNotBlank() }.joinToString(" · "),
    facility = a.healthFacility,
    isToday = a.isOn(today),
    registers = a.registersParticipants,
    exams = a.screenings.flatMap { (typeId, examIds) ->
        val type = types[typeId]
        examIds.map { id ->
            Triple(
                type?.exams?.firstOrNull { it.id == id }?.name ?: id,
                type?.name ?: typeId,
                type?.colorHex?.removePrefix("#")?.takeIf { it.length == 6 }?.toLongOrNull(16)?.let { 0xFF000000 or it },
            )
        }
    }.toImmutableList(),
    surveys = a.surveyIds.mapNotNull(surveyNames::get).toImmutableList(),
    requiresConsent = a.requiresConsent,
    acceptsResults = a.acceptsResults,
    hasScreening = a.hasScreening,
    participants = records.size,
    mine = records.count { it.userId == userId },
    findings = records.count { it.hasFinding },
    selected = a.id == selectedId,
)
