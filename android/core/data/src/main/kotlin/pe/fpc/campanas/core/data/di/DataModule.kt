package pe.fpc.campanas.core.data.di

import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import androidx.datastore.preferences.preferencesDataStoreFile
import org.koin.android.ext.koin.androidContext
import org.koin.core.module.dsl.singleOf
import org.koin.dsl.bind
import org.koin.dsl.module
import pe.fpc.campanas.core.data.snapshot.ScreenSnapshotStore
import pe.fpc.campanas.core.data.BuildConfig
import pe.fpc.campanas.core.data.connectivity.AndroidConnectivityObserver
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.files.RecordFileStore
import pe.fpc.campanas.core.data.remote.AuthRemoteDataSource
import pe.fpc.campanas.core.data.remote.RecordRemoteDataSource
import pe.fpc.campanas.core.data.remote.mock.MockBackend
import pe.fpc.campanas.core.data.remote.mock.MockRecordRemoteDataSource
import pe.fpc.campanas.core.data.remote.SyncRemoteDataSource
import pe.fpc.campanas.core.data.remote.ktor.KtorAuthRemoteDataSource
import pe.fpc.campanas.core.data.remote.ktor.KtorRecordRemoteDataSource
import pe.fpc.campanas.core.data.remote.ktor.KtorSyncRemoteDataSource
import pe.fpc.campanas.core.data.remote.mock.MockAuthRemoteDataSource
import pe.fpc.campanas.core.data.remote.mock.MockSyncRemoteDataSource
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.DefaultAuthRepository
import pe.fpc.campanas.core.data.repository.DefaultCampaignRepository
import pe.fpc.campanas.core.data.repository.DefaultRecordRepository
import pe.fpc.campanas.core.data.repository.DefaultSyncRepository
import pe.fpc.campanas.core.data.repository.DefaultWorkdayRepository
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.UploadWorker
import pe.fpc.campanas.core.data.repository.WorkdayRepository
import io.ktor.client.HttpClient
import pe.fpc.campanas.core.data.repository.DefaultWorkContextRepository
import pe.fpc.campanas.core.data.repository.WorkContextRepository
import pe.fpc.campanas.core.data.session.SessionRefresher
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.network.HttpClientFactory

/** Configuración del backend visible para la UI (p. ej. pistas del modo de prueba). */
data class BackendConfig(val isMock: Boolean)

val dataModule = module {
    single { BackendConfig(isMock = BuildConfig.USE_MOCK_BACKEND) }
    single {
        PreferenceDataStoreFactory.create { androidContext().preferencesDataStoreFile("session") }
    }
    single { SessionStorage(get()) }
    single { AndroidConnectivityObserver(androidContext()) } bind ConnectivityObserver::class

    // Fuentes remotas: backend real (Ktor, core:network) o mocks (RF-60) según
    // USE_MOCK_BACKEND. Los mocks se conservan para tests y para demos sin servidor.
    if (BuildConfig.USE_MOCK_BACKEND) {
        single { MockBackend() }
        single<AuthRemoteDataSource> { MockAuthRemoteDataSource(get()) }
        single<SyncRemoteDataSource> { MockSyncRemoteDataSource(get(), get()) }
        single<RecordRemoteDataSource> { MockRecordRemoteDataSource(get(), get()) }
    } else {
        single {
            val session = get<SessionStorage>()
            val refresher = SessionRefresher(session)
            lateinit var client: HttpClient
            client = HttpClientFactory.create(
                tokenProvider = { session.accessToken() },
                refreshSession = { expired -> refresher.refresh(client, expired) },
            )
            client
        }
        singleOf(::KtorAuthRemoteDataSource) bind AuthRemoteDataSource::class
        singleOf(::KtorSyncRemoteDataSource) bind SyncRemoteDataSource::class
        singleOf(::KtorRecordRemoteDataSource) bind RecordRemoteDataSource::class
    }

    // Trabajo que no debe cancelarse al salir de una pantalla (p. ej. subir tras guardar).
    single { CoroutineScope(SupervisorJob() + Dispatchers.Default) }
    single { RecordFileStore(androidContext()) }
    single { ScreenSnapshotStore(androidContext()) }

    // Lambdas explícitas: los constructores tienen un `clock` con valor por defecto.
    single<AuthRepository> { DefaultAuthRepository(get(), get(), get(), get()) }
    single<CampaignRepository> { DefaultCampaignRepository(get(), get(), get(), get()) }
    single<WorkdayRepository> { DefaultWorkdayRepository(get(), get()) }
    single<RecordRepository> { DefaultRecordRepository(get(), get(), get()) }
    single<WorkContextRepository> { DefaultWorkContextRepository(get(), get()) }
    single<SyncRepository> {
        val context = androidContext()
        DefaultSyncRepository(
            enqueueUpload = { UploadWorker.enqueue(context) },
            remote = get(), campaigns = get(), recordDao = get(), workdayDao = get(), session = get(),
            files = get(), connectivity = get(), appScope = get(),
        )
    }
}

/** Credenciales del backend simulado, para mostrarlas en modo de prueba. */
object MockCredentials {
    const val PASSWORD = MockAuthRemoteDataSource.MOCK_PASSWORD
    const val CODE = MockAuthRemoteDataSource.MOCK_CODE
}
