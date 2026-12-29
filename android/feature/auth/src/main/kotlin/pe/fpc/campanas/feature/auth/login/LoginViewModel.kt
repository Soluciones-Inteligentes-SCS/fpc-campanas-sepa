package pe.fpc.campanas.feature.auth.login

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import pe.fpc.campanas.core.common.onFailure
import pe.fpc.campanas.core.common.onSuccess
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.di.BackendConfig
import pe.fpc.campanas.core.data.repository.AuthError
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.feature.auth.R
import pe.fpc.campanas.feature.auth.toUiText

@Immutable
data class LoginState(
    val isLoading: Boolean = false,
    val isOnline: Boolean = true,
    val emailError: UiText? = null,
    val passwordError: UiText? = null,
    val codeError: UiText? = null,
    val formError: UiText? = null,
    val showMockHint: Boolean = false,
)

sealed interface LoginAction {
    data object OnSubmit : LoginAction
}

/**
 * Ingreso con usuario, contraseña y código de la campaña (una vez por teléfono). Con éxito,
 * el repositorio guarda la sesión y la app pasa sola a elegir el PIN (observa la sesión).
 */
class LoginViewModel(
    private val authRepository: AuthRepository,
    connectivity: ConnectivityObserver,
    backendConfig: BackendConfig,
) : ViewModel() {

    val email = TextFieldState()
    val password = TextFieldState()
    val code = TextFieldState()

    private val _state = MutableStateFlow(LoginState(showMockHint = backendConfig.isMock))
    val state = _state.asStateFlow()

    init {
        connectivity.isOnline
            .onEach { online -> _state.update { it.copy(isOnline = online) } }
            .launchIn(viewModelScope)
        // Al corregir un campo se limpia su error.
        snapshotFlow { email.text.toString() }.drop(1)
            .onEach { _state.update { it.copy(emailError = null, formError = null) } }
            .launchIn(viewModelScope)
        snapshotFlow { password.text.toString() }.drop(1)
            .onEach { _state.update { it.copy(passwordError = null, formError = null) } }
            .launchIn(viewModelScope)
        snapshotFlow { code.text.toString() }.drop(1)
            .onEach { _state.update { it.copy(codeError = null, formError = null) } }
            .launchIn(viewModelScope)
    }

    fun onAction(action: LoginAction) {
        when (action) {
            LoginAction.OnSubmit -> submit()
        }
    }

    private fun submit() {
        if (_state.value.isLoading) return
        val user = email.text.toString().trim()
        val pass = password.text.toString()
        val accessCode = normalizeCode(code.text.toString())
        val emailError = if (user.length >= MIN_USER) null else UiText.Resource(R.string.auth_error_email)
        val passwordError = if (pass.length >= MIN_PASSWORD) null else UiText.Resource(R.string.auth_error_password)
        _state.update { it.copy(emailError = emailError, passwordError = passwordError, codeError = null, formError = null) }
        if (emailError != null || passwordError != null) return

        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            authRepository.login(user, pass, accessCode)
                .onSuccess { _state.update { it.copy(isLoading = false) } }
                .onFailure { error ->
                    // Los errores del código van bajo su campo; el resto, arriba del botón.
                    val onCode = error is AuthError.AccessCodeRequired || error is AuthError.AccessCodeInvalid
                    _state.update {
                        it.copy(
                            isLoading = false,
                            codeError = if (onCode) error.toUiText() else null,
                            formError = if (onCode) null else error.toUiText(),
                        )
                    }
                }
        }
    }

    private companion object {
        const val MIN_USER = 3
        const val MIN_PASSWORD = 6
    }
}

/** El código se escribe sin importar mayúsculas, espacios ni guiones. */
internal fun normalizeCode(value: String): String = value.uppercase().filter { it.isLetterOrDigit() }
