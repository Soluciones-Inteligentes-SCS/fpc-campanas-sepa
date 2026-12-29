package pe.fpc.campanas.core.network

import android.util.Log
import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.engine.android.Android
import io.ktor.client.plugins.HttpSend
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.plugin
import io.ktor.client.plugins.api.createClientPlugin
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.plugins.logging.LogLevel
import io.ktor.client.plugins.logging.Logger
import io.ktor.client.plugins.logging.Logging
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

/** JSON del backend: tolera campos nuevos para no romper la app cuando el servidor crece. */
val NetworkJson = Json {
    ignoreUnknownKeys = true
    explicitNulls = true
    encodeDefaults = true
}

object HttpClientFactory {

    /**
     * @param tokenProvider token de acceso de la sesión actual, o `null` sin sesión. Se lee en
     * cada petición, así el cliente sirve antes y después del login sin recrearlo.
     */
    fun create(
        tokenProvider: suspend () -> String?,
        /**
         * Renueva la sesión tras un 401 y devuelve el token nuevo, o `null` si no se pudo. La
         * petición se repite una vez con el token nuevo: nunca se pide OTP en campo (RM-01).
         */
        refreshSession: (suspend (expiredToken: String?) -> String?)? = null,
        baseUrl: String = BuildConfig.API_BASE_URL,
        engine: HttpClientEngine = Android.create(),
        enableLogging: Boolean = BuildConfig.DEBUG,
    ): HttpClient = HttpClient(engine) {
        expectSuccess = false

        install(ContentNegotiation) { json(NetworkJson) }

        install(HttpTimeout) {
            connectTimeoutMillis = CONNECT_TIMEOUT_MS
            requestTimeoutMillis = REQUEST_TIMEOUT_MS
            socketTimeoutMillis = REQUEST_TIMEOUT_MS
        }

        install(bearerAuth(tokenProvider))

        if (enableLogging) {
            install(Logging) {
                level = LogLevel.INFO
                logger = object : Logger {
                    override fun log(message: String) {
                        Log.d(LOG_TAG, message)
                    }
                }
                sanitizeHeader { it == HttpHeaders.Authorization }
            }
        }

        defaultRequest {
            url(baseUrl)
            contentType(ContentType.Application.Json)
        }
    }.also { client ->
        if (refreshSession == null) return@also
        client.plugin(HttpSend).intercept { request ->
            val call = execute(request)
            if (call.response.status.value != 401 || request.url.buildString().contains("/auth/")) return@intercept call
            val used = request.headers[HttpHeaders.Authorization]?.removePrefix("Bearer ")
            val token = refreshSession(used) ?: return@intercept call
            request.headers[HttpHeaders.Authorization] = "Bearer $token"
            execute(request)
        }
    }

    private fun bearerAuth(tokenProvider: suspend () -> String?) = createClientPlugin("BearerAuth") {
        onRequest { request, _ ->
            val token = tokenProvider()
            if (!token.isNullOrBlank() && !request.headers.contains(HttpHeaders.Authorization)) {
                request.headers.append(HttpHeaders.Authorization, "Bearer $token")
            }
        }
    }

    private const val CONNECT_TIMEOUT_MS = 15_000L

    // Generoso: los audios pueden pesar varios MB con señal débil en campo.
    private const val REQUEST_TIMEOUT_MS = 60_000L
    private const val LOG_TAG = "CampanasHttp"
}
