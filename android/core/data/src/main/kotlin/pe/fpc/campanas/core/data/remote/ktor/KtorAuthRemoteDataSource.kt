package pe.fpc.campanas.core.data.remote.ktor

import io.ktor.client.HttpClient
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.serialization.Serializable
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.common.mapError
import pe.fpc.campanas.core.data.remote.ApiErrorCodes
import pe.fpc.campanas.core.data.remote.ApiRoutes
import pe.fpc.campanas.core.data.remote.AuthRemoteDataSource
import pe.fpc.campanas.core.data.remote.LoginRequestDto
import pe.fpc.campanas.core.data.remote.MobileSessionDto
import pe.fpc.campanas.core.data.remote.RefreshRequestDto
import pe.fpc.campanas.core.data.repository.AuthError
import pe.fpc.campanas.core.network.ApiError
import pe.fpc.campanas.core.network.NetworkJson
import pe.fpc.campanas.core.network.safeCall
import pe.fpc.campanas.core.network.safeEmptyCall

internal class KtorAuthRemoteDataSource(private val client: HttpClient) : AuthRemoteDataSource {

    override suspend fun login(email: String, password: String, accessCode: String?): Result<MobileSessionDto, AuthError> =
        safeCall<MobileSessionDto> {
            client.post(ApiRoutes.LOGIN) { setBody(LoginRequestDto(email, password, accessCode)) }
        }.mapError(::toAuthError)

    // Sin red o con error, la sesión local se cierra igual (lo decide AuthRepository).
    override suspend fun logout(refreshToken: String?) {
        safeEmptyCall {
            client.post(ApiRoutes.LOGOUT) { if (refreshToken != null) setBody(RefreshRequestDto(refreshToken)) }
        }
    }
}

/** Detalles que acompañan a algunos códigos de error del login. */
@Serializable
private data class LoginErrorBody(
    val campaignName: String? = null,
    val validFrom: String? = null,
    val validUntil: String? = null,
    val retryAfterSec: Int? = null,
)

internal fun toAuthError(error: ApiError): AuthError {
    val detail = error.body?.let { runCatching { NetworkJson.decodeFromString<LoginErrorBody>(it) }.getOrNull() }
        ?: LoginErrorBody()
    return when (error.code) {
        ApiErrorCodes.INVALID_CREDENTIALS -> AuthError.InvalidCredentials
        ApiErrorCodes.ACCOUNT_DISABLED -> AuthError.AccountDisabled
        ApiErrorCodes.ACCOUNT_OUT_OF_PERIOD -> AuthError.AccountOutOfPeriod
        ApiErrorCodes.MOBILE_ACCESS_DISABLED -> AuthError.MobileAccessDisabled
        ApiErrorCodes.ACCESS_CODE_REQUIRED -> AuthError.AccessCodeRequired
        ApiErrorCodes.ACCESS_CODE_INVALID -> AuthError.AccessCodeInvalid
        ApiErrorCodes.NOT_ASSIGNED -> AuthError.NotAssigned(detail.campaignName)
        ApiErrorCodes.OUTSIDE_WINDOW -> AuthError.OutsideWindow(detail.campaignName, detail.validFrom, detail.validUntil)
        ApiErrorCodes.TOO_MANY_ATTEMPTS -> AuthError.TooManyAttempts(detail.retryAfterSec)
        else -> AuthError.Network(error.network)
    }
}
