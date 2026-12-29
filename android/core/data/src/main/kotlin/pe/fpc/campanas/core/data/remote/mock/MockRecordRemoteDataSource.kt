package pe.fpc.campanas.core.data.remote.mock

import kotlinx.coroutines.delay
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.remote.ParticipantDto
import pe.fpc.campanas.core.data.remote.ParticipantsResponseDto
import pe.fpc.campanas.core.data.remote.PatchError
import pe.fpc.campanas.core.data.remote.RecordDto
import pe.fpc.campanas.core.data.remote.RecordPatchDto
import pe.fpc.campanas.core.data.remote.RecordRejected
import pe.fpc.campanas.core.data.remote.RecordRemoteDataSource
import pe.fpc.campanas.core.data.remote.WorkdayDto
import kotlin.time.Clock

internal class MockRecordRemoteDataSource(
    private val connectivity: ConnectivityObserver,
    private val backend: MockBackend,
    private val clock: Clock = Clock.System,
) : RecordRemoteDataSource {

    override suspend fun putWorkday(workday: WorkdayDto) = respond()

    override suspend fun putRecord(record: RecordDto): Result<RecordRejected?, DataError.Network> {
        val r = respond()
        if (r is Result.Failure) return r
        backend.put(record)
        return Result.Success(null)
    }

    override suspend fun putSignature(clientId: String, png: ByteArray) = respond()

    override suspend fun putAudio(clientId: String, audio: ByteArray, durationMs: Long): EmptyResult<DataError.Network> =
        respond().also { if (it is Result.Success) backend.onAudio(clientId, durationMs) }

    override suspend fun patchSection(clientId: String, patch: RecordPatchDto): Result<ParticipantDto, PatchError> {
        val r = respond()
        if (r is Result.Failure) return Result.Failure(PatchError.Network(r.error))
        val (ok, current) = backend.patch(clientId, patch.section, patch.baseVersion, patch.values)
            ?: return Result.Failure(PatchError.Rejected("RECORD_NOT_FOUND"))
        return if (ok) Result.Success(current) else Result.Failure(PatchError.Conflict(current))
    }

    override suspend fun participants(): Result<ParticipantsResponseDto, DataError.Network> {
        val r = respond()
        if (r is Result.Failure) return r
        return Result.Success(ParticipantsResponseDto(clock.now().toString(), backend.roster()))
    }

    private suspend fun respond(): EmptyResult<DataError.Network> {
        delay(MOCK_LATENCY_MS / 4)
        return if (connectivity.isOnlineNow()) Result.Success(Unit) else Result.Failure(DataError.Network.NO_INTERNET)
    }
}
