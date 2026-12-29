package pe.fpc.campanas.core.data.remote.mock

import kotlinx.coroutines.delay
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.remote.AuthRemoteDataSource
import pe.fpc.campanas.core.data.remote.MobileSessionDto
import pe.fpc.campanas.core.data.remote.SessionAccessDto
import pe.fpc.campanas.core.data.remote.UserDto
import pe.fpc.campanas.core.data.repository.AuthError
import java.util.UUID
import kotlin.time.Clock
import kotlin.time.Duration.Companion.days

/**
 * Backend de acceso simulado (docs/api.md §Mocks): cualquier correo con la contraseña
 * [MOCK_PASSWORD] y el código de campaña [MOCK_CODE]. Un usuario que empieza con «admin» o
 * «coord» entra como administrador o coordinador, sin código ni límite de tiempo, como en la
 * API. Respeta la red real del teléfono.
 */
internal class MockAuthRemoteDataSource(
    private val connectivity: ConnectivityObserver,
    private val clock: Clock = Clock.System,
) : AuthRemoteDataSource {

    override suspend fun login(email: String, password: String, accessCode: String?): Result<MobileSessionDto, AuthError> {
        delay(MOCK_LATENCY_MS)
        if (!connectivity.isOnlineNow()) return Result.Failure(AuthError.Network(DataError.Network.NO_INTERNET))
        if (password != MOCK_PASSWORD) return Result.Failure(AuthError.InvalidCredentials)
        val user = email.lowercase()
        val role = when {
            user.startsWith("admin") -> "ADMINISTRADOR"
            user.startsWith("coord") -> "COORDINADOR"
            else -> "PROMOTER"
        }
        val free = role != "PROMOTER"
        if (!free) {
            val code = accessCode?.uppercase()?.filter { it.isLetterOrDigit() }.orEmpty()
            if (code.isEmpty()) return Result.Failure(AuthError.AccessCodeRequired)
            if (code != MOCK_CODE) return Result.Failure(AuthError.AccessCodeInvalid)
        }
        val now = clock.now()
        return Result.Success(
            MobileSessionDto(
                accessToken = "mock-access-${UUID.randomUUID()}",
                refreshToken = "mock-refresh-${UUID.randomUUID()}",
                user = UserDto(
                    id = "mock-${email.lowercase()}",
                    name = nameFrom(email),
                    email = email,
                    role = role,
                ),
                serverTime = now.toString(),
                access = if (free) {
                    SessionAccessDto(permanent = true, validUntil = null)
                } else {
                    SessionAccessDto(permanent = false, validUntil = (now + 30.days).toString())
                },
            ),
        )
    }

    override suspend fun logout(refreshToken: String?) {
        delay(MOCK_LATENCY_MS / 2)
    }

    // "rosa.medina@fpc.org.pe" → "Rosa Medina"
    private fun nameFrom(email: String): String =
        email.substringBefore("@").split('.', '_', '-')
            .filter { it.isNotBlank() }
            .joinToString(" ") { part -> part.replaceFirstChar { it.uppercase() } }

    companion object {
        const val MOCK_PASSWORD = "sepa2026"
        const val MOCK_CODE = "8E5RBN"
    }
}

internal const val MOCK_LATENCY_MS = 800L
