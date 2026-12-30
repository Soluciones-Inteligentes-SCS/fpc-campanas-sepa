package pe.fpc.campanas.core.navigation

import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

/** Destinos de la pila raíz. Las pestañas viven dentro de [MainKey]. */
@Serializable
data object LoginKey : NavKey

/** App con barra inferior (Inicio, Campañas, Participantes, Más). */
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

/** Bienvenida tras ingresar (pantalla 37): una sola vez, antes de la app. */
@Serializable
data object WelcomeKey : NavKey

/**
 * Una parte de la ficha (consentimiento, encuesta, pruebas, observación). [section] es su
 * nombre en el contrato. [showResult] abre la nota de la encuesta; [restart] la vuelve a tomar.
 */
@Serializable
data class SectionEditKey(
    val recordId: String,
    val section: String,
    val showResult: Boolean = false,
    val restart: Boolean = false,
) : NavKey

/** Participantes de una campaña (se entra desde Campañas). */
@Serializable
data class CampaignKey(val campaignId: String) : NavKey

/** Pestañas de la barra inferior. */
@Serializable
enum class TopLevelTab { TODAY, CAMPAIGNS, PARTICIPANTS, MORE }
