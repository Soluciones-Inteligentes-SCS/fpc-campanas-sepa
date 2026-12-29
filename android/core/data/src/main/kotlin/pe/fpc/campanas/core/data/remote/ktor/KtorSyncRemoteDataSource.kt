package pe.fpc.campanas.core.data.remote.ktor

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.common.mapError
import pe.fpc.campanas.core.data.remote.ApiRoutes
import pe.fpc.campanas.core.data.remote.SyncRemoteDataSource
import pe.fpc.campanas.core.data.remote.SyncResponseDto
import pe.fpc.campanas.core.network.safeCall

internal class KtorSyncRemoteDataSource(private val client: HttpClient) : SyncRemoteDataSource {

    override suspend fun pull(since: String?): Result<SyncResponseDto, DataError.Network> =
        safeCall<SyncResponseDto> {
            client.get(ApiRoutes.SYNC_PULL) {
                if (since != null) parameter("since", since)
            }
        }.mapError { it.network }
}
