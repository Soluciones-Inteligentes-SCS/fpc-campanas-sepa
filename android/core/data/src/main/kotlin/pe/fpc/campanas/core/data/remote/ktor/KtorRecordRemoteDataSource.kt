package pe.fpc.campanas.core.data.remote.ktor

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.patch
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.contentType
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.common.mapError
import pe.fpc.campanas.core.data.remote.ApiErrorCodes
import pe.fpc.campanas.core.data.remote.ApiRoutes
import pe.fpc.campanas.core.data.remote.ParticipantDto
import pe.fpc.campanas.core.data.remote.ParticipantsResponseDto
import pe.fpc.campanas.core.data.remote.PatchError
import pe.fpc.campanas.core.data.remote.RecordDto
import pe.fpc.campanas.core.data.remote.RecordPatchConflictDto
import pe.fpc.campanas.core.data.remote.RecordPatchDto
import pe.fpc.campanas.core.data.remote.RecordRejected
import pe.fpc.campanas.core.data.remote.RecordRemoteDataSource
import pe.fpc.campanas.core.data.remote.WorkdayDto
import pe.fpc.campanas.core.network.NetworkJson
import pe.fpc.campanas.core.network.safeCall
import pe.fpc.campanas.core.network.safeEmptyCall
import pe.fpc.campanas.core.network.safeRequest

/**
 * Escrituras idempotentes por `clientId`. Un 404 RECORD_NOT_FOUND (firma o audio antes que el
 * registro) queda como [DataError.Network.UNKNOWN] y se reintenta en la próxima subida.
 */
internal class KtorRecordRemoteDataSource(private val client: HttpClient) : RecordRemoteDataSource {

    override suspend fun putWorkday(workday: WorkdayDto): EmptyResult<DataError.Network> =
        safeEmptyCall { client.put(ApiRoutes.workday(workday.clientId)) { setBody(workday) } }
            .mapError { it.network }

    // 400 y 409 son rechazos de negocio: no se reintentan solos, se muestran en Envíos.
    override suspend fun putRecord(record: RecordDto): Result<RecordRejected?, DataError.Network> =
        when (val r = safeEmptyCall { client.put(ApiRoutes.record(record.clientId)) { setBody(record) } }) {
            is Result.Success -> Result.Success(null)
            is Result.Failure -> if (r.error.status in RejectedStatuses) {
                Result.Success(RecordRejected(r.error.code))
            } else {
                Result.Failure(r.error.network)
            }
        }

    override suspend fun putSignature(clientId: String, png: ByteArray): EmptyResult<DataError.Network> =
        safeEmptyCall {
            client.put(ApiRoutes.signature(clientId)) {
                contentType(ContentType.Image.PNG)
                setBody(png)
            }
        }.mapError { it.network }

    override suspend fun putAudio(clientId: String, audio: ByteArray, durationMs: Long): EmptyResult<DataError.Network> =
        safeEmptyCall {
            client.put(ApiRoutes.audio(clientId)) {
                parameter("durationMs", durationMs)
                // RecordFileStore graba AAC en contenedor .m4a.
                contentType(AUDIO_M4A)
                setBody(audio)
            }
        }.mapError { it.network }

    override suspend fun patchSection(clientId: String, patch: RecordPatchDto): Result<ParticipantDto, PatchError> {
        var conflict: ParticipantDto? = null
        val result = safeRequest(
            request = {
                val response = client.patch(ApiRoutes.record(clientId)) { setBody(patch) }
                if (response.status.value == 409) {
                    // El cuerpo trae la ficha vigente; se lee aquí porque safeRequest solo
                    // conserva el código.
                    conflict = runCatching {
                        NetworkJson.decodeFromString<RecordPatchConflictDto>(response.bodyAsText()).current
                    }.getOrNull()
                }
                response
            },
            onSuccess = { it.body<ParticipantDto>() },
        )
        return when (result) {
            is Result.Success -> result
            is Result.Failure -> {
                val e = result.error
                val current = conflict
                when {
                    e.code == ApiErrorCodes.SECTION_CONFLICT && current != null -> Result.Failure(PatchError.Conflict(current))
                    e.status in RejectedStatuses -> Result.Failure(PatchError.Rejected(e.code))
                    else -> Result.Failure(PatchError.Network(e.network))
                }
            }
        }
    }

    override suspend fun participants(): Result<ParticipantsResponseDto, DataError.Network> =
        safeCall<ParticipantsResponseDto> { client.get(ApiRoutes.PARTICIPANTS) }.mapError { it.network }

    private companion object {
        val AUDIO_M4A = ContentType("audio", "mp4")

        /** Respuestas que no se arreglan reintentando: hay que corregir algo. */
        val RejectedStatuses = setOf(400, 404, 409, 422, 423)
    }
}
