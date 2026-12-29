package pe.fpc.campanas.core.data.session

import io.ktor.client.HttpClient
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.remote.ApiRoutes
import pe.fpc.campanas.core.data.remote.MobileSessionDto
import pe.fpc.campanas.core.data.remote.RefreshRequestDto
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.network.safeCall
import kotlin.time.Instant

/**
 * Renueva la sesión sin pedir el código (CM-09). Varias peticiones con 401 a la vez renuevan
 * una sola vez: si el token ya cambió desde que salió la petición, se usa el nuevo. Cada
 * renovación vuelve a anclar el reloj y actualiza hasta cuándo se puede abrir sin señal.
 */
internal class SessionRefresher(private val session: SessionStorage) {
    private val mutex = Mutex()

    suspend fun refresh(client: HttpClient, expiredToken: String?): String? = mutex.withLock {
        val current = session.accessToken()
        if (current != null && current != expiredToken) return current
        val refreshToken = session.refreshToken() ?: return null
        val result = safeCall<MobileSessionDto> {
            client.post(ApiRoutes.REFRESH) { setBody(RefreshRequestDto(refreshToken)) }
        }
        when (result) {
            is Result.Success -> {
                session.updateTokens(result.data.accessToken, result.data.refreshToken)
                TrustedClock.anchor(result.data.serverTime)
                result.data.access?.let { a ->
                    session.setAccess(a.permanent, a.validUntil?.let { runCatching { Instant.parse(it) }.getOrNull() })
                }
                result.data.accessToken
            }
            is Result.Failure -> {
                // 401/403: la sesión ya no se puede renovar. Sin red no se marca nada.
                if (result.error.status == 401 || result.error.status == 403) session.setSessionExpired()
                null
            }
        }
    }
}
