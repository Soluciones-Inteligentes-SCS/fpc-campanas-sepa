package pe.fpc.campanas.feature.campaigns.home

import kotlinx.collections.immutable.toImmutableList
import kotlinx.serialization.Serializable

/**
 * Lo que mostró Inicio la última vez, para dibujarlo al abrir la app mientras se lee la base
 * cifrada. Solo datos no sensibles: el nombre de quien usa la app, campañas y conteos. Las
 * fichas por terminar (nombres de participantes) no se guardan: llegan desde la base un momento
 * después. Vale solo el mismo día ([today]); se borra al cerrar sesión.
 */
@Serializable
internal data class HomeSnapshot(
    val today: String,
    val firstName: String,
    val date: String,
    val online: Boolean,
    val pending: Int,
    val problems: Int,
    val lastSync: String?,
    val neverSynced: Boolean,
    val active: Active?,
    val campaigns: List<Mini>,
    val upcoming: List<Upcoming>,
) {
    @Serializable
    data class Active(
        val activityId: String,
        val campaignId: String,
        val campaign: String,
        val activity: String,
        val today: Int,
        val mine: Int,
        val outOfDate: Boolean,
    )

    @Serializable
    data class Option(val id: String, val label: String, val detail: String)

    @Serializable
    data class Mini(
        val id: String,
        val name: String,
        val where: String,
        val line: String,
        val today: List<Option>,
        val nextDate: String?,
        val active: Boolean,
        val includes: List<String>,
    )

    @Serializable
    data class Upcoming(val id: String, val name: String, val where: String, val day: String, val month: String)

    fun toState(): HomeState = HomeState(
        loading = false,
        firstName = firstName,
        date = date,
        online = online,
        pending = pending,
        problems = problems,
        lastSync = lastSync,
        neverSynced = neverSynced,
        active = active?.let { ActiveUi(it.activityId, it.campaignId, it.campaign, it.activity, it.today, it.mine, it.outOfDate) },
        campaigns = campaigns.map { m ->
            CampaignMiniUi(
                m.id, m.name, m.where, m.line,
                m.today.map { ActivityOptionUi(it.id, it.label, it.detail) }.toImmutableList(),
                m.nextDate, m.active, m.includes.toImmutableList(),
            )
        }.toImmutableList(),
        upcoming = upcoming.map { UpcomingUi(it.id, it.name, it.where, it.day, it.month) }.toImmutableList(),
    )

    companion object {
        fun of(state: HomeState, today: String) = HomeSnapshot(
            today = today,
            firstName = state.firstName,
            date = state.date,
            online = state.online,
            pending = state.pending,
            problems = state.problems,
            lastSync = state.lastSync,
            neverSynced = state.neverSynced,
            active = state.active?.let { Active(it.activityId, it.campaignId, it.campaign, it.activity, it.today, it.mine, it.outOfDate) },
            campaigns = state.campaigns.map { m ->
                Mini(m.id, m.name, m.where, m.line, m.today.map { Option(it.id, it.label, it.detail) }, m.nextDate, m.active, m.includes)
            },
            upcoming = state.upcoming.map { Upcoming(it.id, it.name, it.where, it.day, it.month) },
        )
    }
}
