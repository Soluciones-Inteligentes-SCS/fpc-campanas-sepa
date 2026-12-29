package pe.fpc.campanas.core.network

import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandler
import io.ktor.client.engine.mock.respond
import io.ktor.client.request.get
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.Serializable
import org.junit.Assert.assertEquals
import org.junit.Test
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result
import java.io.IOException

class SafeCallTest {

    @Serializable
    data class Pong(val status: String)

    private val json = headersOf(HttpHeaders.ContentType, "application/json")

    private fun client(token: String? = null, handler: MockRequestHandler) =
        HttpClientFactory.create(
            tokenProvider = { token },
            baseUrl = "https://example.test",
            engine = MockEngine(handler),
            enableLogging = false,
        )

    @Test
    fun `success decodes body ignoring unknown keys`() = runTest {
        val http = client { respond("""{"status":"ok","uptime":1}""", HttpStatusCode.OK, json) }
        val result = safeCall<Pong> { http.get("/health") }
        assertEquals(Result.Success(Pong("ok")), result)
    }

    @Test
    fun `error body code and status are exposed`() = runTest {
        val http = client { respond("""{"error":"ACCESS_CODE_INVALID","retryAfterSec":60}""", HttpStatusCode.BadRequest, json) }
        val result = safeCall<Pong> { http.get("/x") }
        assertEquals(
            Result.Failure(
                ApiError(DataError.Network.UNKNOWN, 400, "ACCESS_CODE_INVALID", """{"error":"ACCESS_CODE_INVALID","retryAfterSec":60}"""),
            ),
            result,
        )
    }

    @Test
    fun `server error maps to SERVER_ERROR`() = runTest {
        val http = client { respond("boom", HttpStatusCode.BadGateway) }
        val result = safeEmptyCall { http.get("/x") }
        assertEquals(Result.Failure(ApiError(DataError.Network.SERVER_ERROR, 502, null, "boom")), result)
    }

    @Test
    fun `io failure maps to NO_INTERNET`() = runTest {
        val http = client { throw IOException("offline") }
        val result = safeEmptyCall { http.get("/x") }
        assertEquals(Result.Failure(ApiError(DataError.Network.NO_INTERNET)), result)
    }

    @Test
    fun `bearer token is sent when present`() = runTest {
        var auth: String? = null
        val http = client(token = "abc") { request ->
            auth = request.headers[HttpHeaders.Authorization]
            respond("", HttpStatusCode.NoContent)
        }
        safeEmptyCall { http.get("/x") }
        assertEquals("Bearer abc", auth)
    }
}
