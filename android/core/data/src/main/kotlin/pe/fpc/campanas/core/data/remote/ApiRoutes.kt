package pe.fpc.campanas.core.data.remote

/**
 * Rutas del backend móvil (fpc-campanas-sepa, `backend/src/routes/mobile.routes.ts`).
 * Todas cuelgan de [BASE]. Las escrituras son idempotentes por `clientId`.
 */
object ApiRoutes {
    const val BASE = "/api/mobile"

    const val LOGIN = "$BASE/auth/login"
    const val LOGOUT = "$BASE/auth/logout"
    const val REFRESH = "$BASE/auth/refresh"

    /** Padrón de las campañas publicadas. */
    const val PARTICIPANTS = "$BASE/participants"

    /** `?since=<iso>` opcional. */
    const val SYNC_PULL = "$BASE/sync/pull"

    fun workday(clientId: String) = "$BASE/workdays/$clientId"
    fun record(clientId: String) = "$BASE/records/$clientId"

    /** Cuerpo binario `image/png`. */
    fun signature(clientId: String) = "$BASE/records/$clientId/signature"

    /** Cuerpo binario del audio y `?durationMs=`. */
    fun audio(clientId: String) = "$BASE/records/$clientId/audio"
}

/** Códigos de error del backend (`{ "error": "<código>" }`). */
object ApiErrorCodes {
    /** 401 en login. */
    const val INVALID_CREDENTIALS = "INVALID_CREDENTIALS"

    /** 403: la cuenta está desactivada. */
    const val ACCOUNT_DISABLED = "ACCOUNT_DISABLED"

    /** 403: la cuenta está fuera de su periodo de activación. */
    const val ACCOUNT_OUT_OF_PERIOD = "ACCOUNT_OUT_OF_PERIOD"

    /** 400: hay que escribir el código de la campaña. */
    const val ACCESS_CODE_REQUIRED = "ACCESS_CODE_REQUIRED"

    /** 401: el código no es de ninguna campaña. Cuenta como intento fallido. */
    const val ACCESS_CODE_INVALID = "ACCESS_CODE_INVALID"

    /** 403: la persona no está en el equipo de esa campaña (`campaignName`). */
    const val NOT_ASSIGNED = "NOT_ASSIGNED"

    /** 403: su ventana de acceso no está abierta (`validFrom`, `validUntil`). */
    const val OUTSIDE_WINDOW = "OUTSIDE_WINDOW"

    /** 403: la cuenta no tiene habilitada la app de campo (servidores anteriores). */
    const val MOBILE_ACCESS_DISABLED = "MOBILE_ACCESS_DISABLED"

    /** 429: demasiados intentos (`retryAfterSec`). */
    const val TOO_MANY_ATTEMPTS = "TOO_MANY_ATTEMPTS"

    /** 403 al escribir en una campaña que ya no es suya. */
    const val CAMPAIGN_NOT_IN_APP = "CAMPAIGN_NOT_IN_APP"

    /** 409 en PATCH: otra persona cambió la misma sección. */
    const val SECTION_CONFLICT = "SECTION_CONFLICT"

    /** 404 en signature y audio si el registro no subió antes. */
    const val RECORD_NOT_FOUND = "RECORD_NOT_FOUND"
}
