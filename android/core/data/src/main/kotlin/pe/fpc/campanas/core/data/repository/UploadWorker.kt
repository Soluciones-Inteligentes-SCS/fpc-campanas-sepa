package pe.fpc.campanas.core.data.repository

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.flow.first
import org.koin.core.component.KoinComponent
import org.koin.core.component.get
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result as UploadResult
import pe.fpc.campanas.core.data.session.SessionStorage

internal class UploadWorker(context: Context, params: WorkerParameters) :
    CoroutineWorker(context, params), KoinComponent {

    override suspend fun doWork(): Result {
        val session = get<SessionStorage>()
        if (session.currentUser() == null || session.sessionExpired.first()) return Result.success()
        return when (val result = get<SyncRepository>().pushPending()) {
            is UploadResult.Success -> Result.success()
            is UploadResult.Failure -> when (result.error) {
                DataError.Network.UNAUTHORIZED, DataError.Network.SERIALIZATION -> Result.failure()
                else -> Result.retry()
            }
        }
    }

    companion object {
        fun enqueue(context: Context) {
            val request = OneTimeWorkRequestBuilder<UploadWorker>()
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            // Un guardado durante otro envío necesita una segunda pasada.
            WorkManager.getInstance(context).enqueueUniqueWork(
                "campanas-upload", ExistingWorkPolicy.APPEND_OR_REPLACE, request,
            )
        }
    }
}
