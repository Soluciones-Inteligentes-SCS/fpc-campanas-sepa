package pe.fpc.campanas.core.navigation

import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

/** Destinos de la pila raíz. Las pestañas viven dentro de [MainKey]. */
@Serializable
data object LoginKey : NavKey

/** App con barra inferior (Hoy, Campañas, Participantes, Seguimiento). */
@Serializable
data object MainKey : NavKey

/**
 * Registro de un participante en [activityId] (M-50 a M-57), sin barra inferior.
 * [recordId] retoma un borrador. [documentType] y [document] llegan ya puestos desde una
 * búsqueda sin resultados o desde «Registrar en otra actividad». [session] distingue un
 * registro nuevo de otro en la misma actividad.
 */
@Serializable
data class RegistrationKey(
    val activityId: String,
    val recordId: String? = null,
    val documentType: String? = null,
    val document: String? = null,
    val session: String,
) : NavKey

/** Ficha del participante (M-31). */
@Serializable
data class ParticipantKey(val recordId: String) : NavKey

/** Corregir una sección de la ficha (M-32). [section] es su nombre en el contrato. */
@Serializable
data class SectionEditKey(val recordId: String, val section: String) : NavKey

/** Detalle de una campaña con sus actividades (M-21). */
@Serializable
data class CampaignKey(val campaignId: String) : NavKey

/** Envíos (M-60). */
@Serializable
data object SyncKey : NavKey

/** Resumen del día (M-13). */
@Serializable
data object DaySummaryKey : NavKey

/** Cuenta y «Listo para salir» (M-70, M-71). */
@Serializable
data object AccountKey : NavKey

/** Pestañas de la barra inferior. */
@Serializable
enum class TopLevelTab { TODAY, CAMPAIGNS, PARTICIPANTS, FOLLOW_UP }
