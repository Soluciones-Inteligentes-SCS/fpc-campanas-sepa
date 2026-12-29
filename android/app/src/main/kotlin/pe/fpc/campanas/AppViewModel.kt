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
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.LockState
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.SyncStatus
import pe.fpc.campanas.core.model.User

@Immutable
sealed interface SessionUi {
    data object Loading : SessionUi
    data object LoggedOut : SessionUi
    data class LoggedIn(val user: User) : SessionUi

    /** Con sesión, pero falta crear el PIN o escribirlo (en cada arranque de la app). */
    data class Locked(val needsNewPin: Boolean) : SessionUi
}

@Immutable
data class AppState(
    val session: SessionUi = SessionUi.Loading,
    val sync: SyncStatus = SyncStatus(),
)

class AppViewModel(
    private val authRepository: AuthRepository,
    private val syncRepository: SyncRepository,
    connectivity: ConnectivityObserver,
) : ViewModel() {

    val state: StateFlow<AppState> = combine(
        authRepository.currentUser,
        authRepository.lock,
        syncRepository.status,
    ) { user, lock, sync ->
        AppState(
            session = when {
                user == null -> SessionUi.LoggedOut
                lock == LockState.UNLOCKED -> SessionUi.LoggedIn(user)
                else -> SessionUi.Locked(needsNewPin = lock == LockState.NO_PIN)
            },
            sync = sync,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), AppState())

    init {
        // Al ingresar o recuperar la red se sube lo pendiente (D07, D19).
        combine(authRepository.currentUser.map { it?.id }, connectivity.isOnline) { userId, online -> userId to online }
            .distinctUntilChanged()
            .filter { (userId, online) -> userId != null && online }
            .onEach { syncRepository.requestSync() }
            .launchIn(viewModelScope)
    }
}
