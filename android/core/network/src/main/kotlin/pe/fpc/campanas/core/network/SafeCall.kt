package pe.fpc.campanas.core.network

import io.ktor.client.call.body
import io.ktor.client.network.sockets.ConnectTimeoutException
import io.ktor.client.plugins.HttpRequestTimeoutException
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.serialization.ContentConvertException
import kotlinx.coroutines.CancellationException
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Error
import pe.fpc.campanas.core.common.Result
import java.io.IOException
import java.net.SocketTimeoutException
import java.nio.channels.UnresolvedAddressException

/**
 * Fallo de una llamada HTTP. [network] es la categoría genérica; [status] y [code] (el
 * `{ "error": "<CÓDIGO>" }` del backend) permiten a cada fuente mapear errores de negocio.
 * Ambos son `null` si la petición no llegó al servidor.
 */
data class ApiError(
    val network: DataError.Network,
    val status: Int? = null,
    val code: String? = null,
    /** Cuerpo de la respuesta de error, para leer los detalles de algunos códigos. */
    val body: String? = null,
) : Error

@Serializable
private data class ErrorBody(val error: String? = null)

/** Ejecuta la petición sin lanzar excepciones: todo fallo termina en [ApiError]. */
suspend fun <T> safeRequest(
    request: suspend () -> HttpResponse,
    onSuccess: suspend (HttpResponse) -> T,
): Result<T, ApiError> = try {
    val response = request()
    if (response.status.value in 200..299) {
        Result.Success(onSuccess(response))
    } else {
        Result.Failure(response.toApiError())
    }
} catch (e: CancellationException) {
    throw e
} catch (e: Throwable) {
    Result.Failure(ApiError(e.toNetworkError()))
}

suspend inline fun <reified T> safeCall(noinline request: suspend () -> HttpResponse): Result<T, ApiError> =
    safeRequest(request) { it.body<T>() }

/** Para respuestas cuyo cuerpo no interesa (PUT idempotentes, logout). */
suspend fun safeEmptyCall(request: suspend () -> HttpResponse): EmptyResult<ApiError> =
    safeRequest(request) { }

private suspend fun HttpResponse.toApiError(): ApiError {
    val text = runCatching { bodyAsText() }.getOrNull()
    val code = text?.let { runCatching { NetworkJson.decodeFromString<ErrorBody>(it).error }.getOrNull() }
    val network = when (status.value) {
        401, 403 -> DataError.Network.UNAUTHORIZED
        408 -> DataError.Network.REQUEST_TIMEOUT
        429 -> DataError.Network.TOO_MANY_REQUESTS
        in 500..599 -> DataError.Network.SERVER_ERROR
        else -> DataError.Network.UNKNOWN
    }
    return ApiError(network, status.value, code, text)
}

private fun Throwable.toNetworkError(): DataError.Network = when (this) {
    is HttpRequestTimeoutException, is ConnectTimeoutException, is SocketTimeoutException ->
        DataError.Network.REQUEST_TIMEOUT
    is UnresolvedAddressException, is IOException -> DataError.Network.NO_INTERNET
    is SerializationException, is ContentConvertException -> DataError.Network.SERIALIZATION
    else -> DataError.Network.UNKNOWN
}
