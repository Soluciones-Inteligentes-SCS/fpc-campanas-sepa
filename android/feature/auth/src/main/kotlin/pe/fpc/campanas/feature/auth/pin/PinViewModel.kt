package pe.fpc.campanas.feature.auth.pin

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.PinCheck
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.feature.auth.R
import kotlin.time.Instant

enum class PinMode { CREATE, UNLOCK }

@Immutable
data class PinState(
    val mode: PinMode,
    val userName: String = "",
    /** CREATE: ya escribió el PIN y ahora lo repite. */
    val confirming: Boolean = false,
    val isWorking: Boolean = false,
    val error: UiText? = null,
    /** Hasta cuándo puede usar la app; `null`: sin límite. */
    val accessUntil: Instant? = null,
    val accessEnded: Boolean = false,
    val confirmSignOut: Boolean = false,
)

sealed interface PinAction {
    data object OnForgot : PinAction
    data object OnDismissSignOut : PinAction
    data object OnSignOut : PinAction
    data object OnRestart : PinAction
}

/**
 * Crear el PIN (después de ingresar con el código) o escribirlo para abrir la app, también
 * sin señal. Al acertar, la app pasa sola a la pantalla principal (observa el bloqueo).
 */
class PinViewModel(
    private val mode: PinMode,
    private val authRepository: AuthRepository,
) : ViewModel() {

    val pin = TextFieldState()
    private var first: String? = null

    private val _state = MutableStateFlow(PinState(mode))
    val state = _state.asStateFlow()

    init {
        combine(authRepository.currentUser, authRepository.accessUntil) { user, until -> user to until }
            .onEach { (user, until) ->
                _state.update {
                    it.copy(
                        userName = user?.name?.substringBefore(' ').orEmpty(),
                        accessUntil = until,
                        accessEnded = until != null && TrustedClock.now() > until,
                    )
                }
            }
            .launchIn(viewModelScope)
        snapshotFlow { pin.text.toString() }
            .drop(1)
            .distinctUntilChanged()
            .onEach { text ->
                if (text.isNotEmpty()) _state.update { it.copy(error = null) }
                if (text.length == PIN_LENGTH) submit(text)
            }
            .launchIn(viewModelScope)
    }

    fun onAction(action: PinAction) {
        when (action) {
            PinAction.OnForgot -> _state.update { it.copy(confirmSignOut = true) }
            PinAction.OnDismissSignOut -> _state.update { it.copy(confirmSignOut = false) }
            PinAction.OnSignOut -> viewModelScope.launch { authRepository.logout() }
            PinAction.OnRestart -> {
                first = null
                pin.clearText()
                _state.update { it.copy(confirming = false, error = null) }
            }
        }
    }

    private fun submit(value: String) {
        if (_state.value.isWorking) return
        when (mode) {
            PinMode.CREATE -> create(value)
            PinMode.UNLOCK -> unlock(value)
        }
    }

    private fun create(value: String) {
        val chosen = first
        if (chosen == null) {
            if (WEAK.contains(value)) {
                pin.clearText()
                _state.update { it.copy(error = UiText.Resource(R.string.auth_pin_error_weak)) }
                return
            }
            first = value
            pin.clearText()
            _state.update { it.copy(confirming = true) }
            return
        }
        if (chosen != value) {
            first = null
            pin.clearText()
            _state.update { it.copy(confirming = false, error = UiText.Resource(R.string.auth_pin_error_mismatch)) }
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(isWorking = true) }
            authRepository.createPin(value)
        }
    }

    private fun unlock(value: String) {
        viewModelScope.launch {
            _state.update { it.copy(isWorking = true) }
            when (val result = authRepository.unlock(value)) {
                PinCheck.Ok, PinCheck.SignedOut -> Unit
                is PinCheck.Wrong -> {
                    pin.clearText()
                    _state.update {
                        it.copy(isWorking = false, error = UiText.Plural(R.plurals.auth_pin_error_wrong, result.attemptsLeft))
                    }
                }
            }
        }
    }

    private companion object {
        const val PIN_LENGTH = 4
        val WEAK = setOf("0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999", "1234", "4321")
    }
}
