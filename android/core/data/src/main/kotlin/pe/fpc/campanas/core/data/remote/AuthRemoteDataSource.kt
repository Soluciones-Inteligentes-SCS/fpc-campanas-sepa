package pe.fpc.campanas.core.data.remote

import kotlinx.serialization.Serializable
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.repository.AuthError

// Contrato del backend (shared/mobile-dtos.ts). Rutas en [ApiRoutes].

/**
 * Ingreso con usuario, contraseña y el código de la campaña. Quien tiene acceso permanente
 * puede dejar [accessCode] vacío. El código se pide una vez por teléfono: después la app
 * abre con el PIN, también sin señal.
 */
@Serializable
data class LoginRequestDto(val email: String, val password: String, val accessCode: String? = null)

@Serializable
data class UserDto(
    val id: String,
    val name: String,
    val email: String,
    /** PROMOTER | COORDINADOR | ADMINISTRADOR */
    val role: String,
)

@Serializable
data class RefreshRequestDto(val refreshToken: String)

/** Hasta cuándo puede abrir la app sin señal (fin de su ventana o de su periodo). */
@Serializable
data class SessionAccessDto(val permanent: Boolean = false, val validUntil: String? = null)

/** Respuesta de login y de refresh. [serverTime] ancla el reloj de la app. */
@Serializable
data class MobileSessionDto(
    val accessToken: String,
    val refreshToken: String,
    val user: UserDto,
    val serverTime: String? = null,
    val access: SessionAccessDto? = null,
)

interface AuthRemoteDataSource {
    suspend fun login(email: String, password: String, accessCode: String?): Result<MobileSessionDto, AuthError>

    /** Cierra la sesión en el backend (204) y revoca [refreshToken]. Sin red se cierra igual. */
    suspend fun logout(refreshToken: String?)
}
