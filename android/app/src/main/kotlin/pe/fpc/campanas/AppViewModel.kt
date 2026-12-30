package pe.fpc.campanas

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.data.repository.SyncStatus
import pe.fpc.campanas.core.model.User
import kotlin.time.Instant

@Immutable
sealed interface SessionUi {
    data object Loading : SessionUi
    data object LoggedOut : SessionUi
    data class LoggedIn(val user: User, val accessUntil: Instant?) : SessionUi

    /** Venció el periodo de acceso: hay que ingresar de nuevo. Lo pendiente no se pierde. */
    data class Ended(val endedAt: Instant) : SessionUi
}

@Immutable
data class AppState(
    val session: SessionUi = SessionUi.Loading,
    val sync: SyncStatus = SyncStatus(),
)

/**
 * Sesión de la app: se ingresa una vez (correo, contraseña y código de la campaña) y no se pide
 * de nuevo hasta cerrar sesión o hasta que termine el periodo de acceso.
 */
class AppViewModel(
    private val authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
    connectivity: ConnectivityObserver,
) : ViewModel() {

    val state: StateFlow<AppState> = combine(
        authRepository.currentUser,
        authRepository.accessUntil,
        syncRepository.status,
    ) { user, until, sync ->
        AppState(
            session = when {
                user == null -> SessionUi.LoggedOut
                until != null && until < TrustedClock.now() -> SessionUi.Ended(until)
                else -> SessionUi.LoggedIn(user, until)
            },
            sync = sync,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AppState())

    init {
        // Al ingresar o recuperar la red se sube lo pendiente.
        combine(authRepository.currentUser.map { it?.id }, connectivity.isOnline) { userId, online -> userId to online }
            .distinctUntilChanged()
            .filter { (userId, online) -> userId != null && online }
            .onEach { syncRepository.requestSync() }
            .launchIn(viewModelScope)
    }

    /** «Ingresar de nuevo» tras vencer el acceso. */
    fun loginAgain() {
        viewModelScope.launch { authRepository.logout() }
    }
}
