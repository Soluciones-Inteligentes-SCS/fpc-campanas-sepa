package pe.fpc.campanas.core.data.remote.ktor

import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.MockRequestHandler
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import io.ktor.http.content.OutgoingContent
import java.io.IOException
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.JsonObject
import org.junit.Assert.assertEquals
import org.junit.Test
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.remote.PatchError
import pe.fpc.campanas.core.data.remote.RecordPatchDto
import pe.fpc.campanas.core.data.repository.AuthError
import pe.fpc.campanas.core.network.HttpClientFactory

class KtorRemoteDataSourceTest {

    private val json = headersOf(HttpHeaders.ContentType, "application/json")

    private fun client(handler: MockRequestHandler) = HttpClientFactory.create(
        tokenProvider = { null },
        baseUrl = "https://example.test",
        engine = MockEngine(handler),
        enableLogging = false,
    )

    @Test
    fun `login 401 maps to InvalidCredentials`() = runTest {
        val auth = KtorAuthRemoteDataSource(
            client { respond("""{"error":"INVALID_CREDENTIALS"}""", HttpStatusCode.Unauthorized, json) },
        )
        assertEquals(Result.Failure(AuthError.InvalidCredentials), auth.login("a@fpc.pe", "x", "ABC123"))
    }

    @Test
    fun `access code errors carry their details`() = runTest {
        val outside = KtorAuthRemoteDataSource(
            client {
                respond(
                    """{"error":"OUTSIDE_WINDOW","campaignName":"Caravana Norte","validFrom":"2026-12-20T05:00:00Z","validUntil":null}""",
                    HttpStatusCode.Forbidden,
                    json,
                )
            },
        )
        assertEquals(
            Result.Failure(AuthError.OutsideWindow("Caravana Norte", "2026-12-20T05:00:00Z", null)),
            outside.login("a@fpc.pe", "x", "ABC123"),
        )
        val many = KtorAuthRemoteDataSource(
            client { respond("""{"error":"TOO_MANY_ATTEMPTS","retryAfterSec":120}""", HttpStatusCode.TooManyRequests, json) },
        )
        assertEquals(Result.Failure(AuthError.TooManyAttempts(120)), many.login("a@fpc.pe", "x", "ABC123"))
        val required = KtorAuthRemoteDataSource(
            client { respond("""{"error":"ACCESS_CODE_REQUIRED"}""", HttpStatusCode.BadRequest, json) },
        )
        assertEquals(Result.Failure(AuthError.AccessCodeRequired), required.login("a@fpc.pe", "x", null))
    }

    @Test
    fun `login decodes session with access`() = runTest {
        var body = ""
        val auth = KtorAuthRemoteDataSource(
            client { request ->
                body = String(request.body.toByteArray())
                respond(
                    """{"accessToken":"a","refreshToken":"r","user":{"id":"u1","name":"Rosa","email":"r@fpc.pe","role":"PROMOTER"},""" +
                        """"serverTime":"2026-12-20T10:00:00Z","access":{"permanent":false,"validUntil":"2026-12-26T04:59:59Z"}}""",
                    HttpStatusCode.OK,
                    json,
                )
            },
        )
        val result = auth.login("r@fpc.pe", "x", "ABC123") as Result.Success
        assertEquals("2026-12-26T04:59:59Z", result.data.access?.validUntil)
        assertEquals(true, body.contains("\"accessCode\":\"ABC123\""))
    }

    @Test
    fun `network failure maps to AuthError Network`() = runTest {
        val auth = KtorAuthRemoteDataSource(client { throw IOException("offline") })
        assertEquals(
            Result.Failure(AuthError.Network(DataError.Network.NO_INTERNET)),
            auth.login("a@fpc.pe", "x", null),
        )
    }

    @Test
    fun `sync pull sends since and decodes optional fields`() = runTest {
        var since: String? = null
        val sync = KtorSyncRemoteDataSource(
            client { request ->
                since = request.url.parameters["since"]
                respond(
                    """{"serverTime":"2026-12-07T00:00:00Z","campaigns":[],"cancerTypes":[],"surveys":[],"extra":1}""",
                    HttpStatusCode.OK,
                    json,
                )
            },
        )
        val result = sync.pull("2026-12-01T00:00:00Z")
        assertEquals("2026-12-01T00:00:00Z", since)
        assertEquals("2026-12-07T00:00:00Z", (result as Result.Success).data.serverTime)
    }

    @Test
    fun `signature is sent as png to the record route`() = runTest {
        var method: HttpMethod? = null
        var path: String? = null
        var contentType: String? = null
        val records = KtorRecordRemoteDataSource(
            client { request ->
                method = request.method
                path = request.url.encodedPath
                contentType = request.body.contentType?.toString()
                respond("""{"status":"UPLOADED"}""", HttpStatusCode.OK, json)
            },
        )
        assertEquals(Result.Success(Unit), records.putSignature("rec-1", byteArrayOf(1, 2, 3)))
        assertEquals(HttpMethod.Put, method)
        assertEquals("/api/mobile/records/rec-1/signature", path)
        assertEquals("image/png", contentType)
    }

    @Test
    fun `participants 404 maps to a network failure`() = runTest {
        val records = KtorRecordRemoteDataSource(
            client { respond("""{"error":"RECORD_NOT_FOUND"}""", HttpStatusCode.NotFound, json) },
        )
        assertEquals(Result.Failure(DataError.Network.UNKNOWN), records.participants())
    }

    @Test
    fun `conflict returns current participant and section version`() = runTest {
        val records = KtorRecordRemoteDataSource(
            client {
                respond(
                    """{"error":"SECTION_CONFLICT","section":"contact","current":{
                        "clientId":"rec-1","campaignId":"c","form":"ADULT","dni":"12345678","fullName":"Ana",
                        "createdAt":"2026-12-01T00:00:00Z","updatedAt":"2026-12-02T00:00:00Z",
                        "sectionVersions":{"contact":5}
                    }}""",
                    HttpStatusCode.Conflict, json,
                )
            },
        )
        val response = records.patchSection("rec-1", RecordPatchDto("contact", 3, JsonObject(emptyMap())))
        val current = ((response as Result.Failure).error as PatchError.Conflict).current
        assertEquals("rec-1", current.clientId)
        assertEquals(5, current.sectionVersions["contact"])
    }
}

private suspend fun OutgoingContent.toByteArray(): ByteArray = when (this) {
    is OutgoingContent.ByteArrayContent -> bytes()
    else -> ByteArray(0)
}
