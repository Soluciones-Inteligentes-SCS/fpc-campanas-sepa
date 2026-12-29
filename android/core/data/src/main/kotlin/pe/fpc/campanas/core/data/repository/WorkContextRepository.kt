package pe.fpc.campanas.core.data.repository

import pe.fpc.campanas.core.data.time.TrustedClock
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flow
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.model.WorkContext
import pe.fpc.campanas.core.model.activitiesOn
import pe.fpc.campanas.core.model.findActivity

/** Dónde registra hoy el promotor (03 - Arquitectura, «Contexto de registro»). */
data class WorkContextState(
    /** `YYYY-MM-DD` */
    val today: String,
    val selected: WorkContext?,
    /** Actividades con registro de hoy. */
    val todayOptions: List<WorkContext>,
) {
    /** Hay varias actividades hoy y todavía no eligió. */
    val needsChoice: Boolean get() = selected == null && todayOptions.size > 1

    /** La actividad elegida no es de hoy (se registra fuera de fecha). */
    val outOfDate: Boolean get() = selected != null && !selected.activity.isOn(today)
}

interface WorkContextRepository {
    val state: Flow<WorkContextState>

    /** Fija la actividad hasta mañana. */
    suspend fun choose(activityId: String)
}

internal class DefaultWorkContextRepository(
    private val campaigns: CampaignRepository,
    private val session: SessionStorage,
) : WorkContextRepository {

    // Cambia de día sin reabrir la app.
    private val today: Flow<String> = flow {
        while (true) {
            emit(TrustedClock.today())
            delay(60_000)
        }
    }.distinctUntilChanged()

    override val state: Flow<WorkContextState> = combine(campaigns.campaigns, session.workContext, today) { list, saved, date ->
        // Solo campañas con la ventana de acceso abierta (hora confiable, también sin señal).
        val now = TrustedClock.now()
        val options = list.filter { it.isOpenAt(now) }.activitiesOn(date)
        val chosen = saved?.let { (id, chosenOn) ->
            list.findActivity(id)?.takeIf { chosenOn == date || it.activity.isOn(date) }
        }
        WorkContextState(
            today = date,
            selected = chosen ?: options.singleOrNull(),
            todayOptions = options,
        )
    }

    override suspend fun choose(activityId: String) {
        session.setWorkContext(activityId, TrustedClock.today())
    }
}
