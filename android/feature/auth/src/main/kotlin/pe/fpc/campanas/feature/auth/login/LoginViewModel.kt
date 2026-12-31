package pe.fpc.campanas.feature.auth.login

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.snapshotFlow
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.filter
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

enum class LoginStep { CREDENTIALS, CODE }

@Immutable
data class LoginState(
    val step: LoginStep = LoginStep.CREDENTIALS,
    val isLoading: Boolean = false,
    val isOnline: Boolean = true,
    val emailError: UiText? = null,
    val passwordError: UiText? = null,
    val codeError: UiText? = null,
    val showMockHint: Boolean = false,
    /** Correo con el que se está ingresando (se muestra en el paso del código). */
    val email: String = "",
)

sealed interface LoginAction {
    data object OnSubmit : LoginAction
    data object OnBackToCredentials : LoginAction
}

/**
 * Ingreso en dos pasos, sin PIN: primero correo y contraseña; si su cuenta lo necesita, el
 * código de la campaña que le da su coordinador. El servidor revisa la contraseña antes de
 * pedir el código, así que un error de contraseña aparece en el primer paso. Con éxito, el
 * repositorio guarda la sesión y la app sigue sola (observa la sesión).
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
        snapshotFlow { email.text.toString() }.drop(1)
            .onEach { _state.update { it.copy(emailError = null, passwordError = null) } }
            .launchIn(viewModelScope)
        // Al fallar la contraseña se vacía el campo: eso no cuenta como escribir, el error se queda.
        snapshotFlow { password.text.toString() }.drop(1)
            .filter { it.isNotEmpty() }
            .onEach { _state.update { it.copy(passwordError = null) } }
            .launchIn(viewModelScope)
        snapshotFlow { code.text.toString() }.drop(1)
            .onEach { _state.update { it.copy(codeError = null) } }
            .launchIn(viewModelScope)
    }

    fun onAction(action: LoginAction) {
        when (action) {
            LoginAction.OnSubmit -> if (_state.value.step == LoginStep.CREDENTIALS) submitCredentials() else submitCode()
            LoginAction.OnBackToCredentials -> {
                code.clearText()
                _state.update { it.copy(step = LoginStep.CREDENTIALS, codeError = null) }
            }
        }
    }

    private fun submitCredentials() {
        if (_state.value.isLoading) return
        val user = email.text.toString().trim()
        val pass = password.text.toString()
        val emailError = if (user.length >= MIN_USER) null else UiText.Resource(R.string.auth_error_email)
        val passwordError = if (pass.length >= MIN_PASSWORD) null else UiText.Resource(R.string.auth_error_password)
        _state.update { it.copy(emailError = emailError, passwordError = passwordError) }
        if (emailError != null || passwordError != null) return

        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            authRepository.login(user, pass, null)
                .onSuccess { _state.update { it.copy(isLoading = false) } }
                .onFailure { error ->
                    when (error) {
                        // Contraseña correcta: falta el código de la campaña.
                        AuthError.AccessCodeRequired, AuthError.AccessCodeInvalid ->
                            _state.update { it.copy(isLoading = false, step = LoginStep.CODE, email = user, codeError = null) }
                        else -> {
                            if (error == AuthError.InvalidCredentials) password.clearText()
                            _state.update { it.copy(isLoading = false, passwordError = error.toUiText()) }
                        }
                    }
                }
        }
    }

    private fun submitCode() {
        val s = _state.value
        if (s.isLoading) return
        val accessCode = normalizeCode(code.text.toString())
        if (accessCode.length < CODE_LENGTH) return
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            authRepository.login(email.text.toString().trim(), password.text.toString(), accessCode)
                .onSuccess { _state.update { it.copy(isLoading = false) } }
                .onFailure { error -> _state.update { it.copy(isLoading = false, codeError = error.toUiText()) } }
        }
    }

    internal companion object {
        const val MIN_USER = 3
        const val MIN_PASSWORD = 6
        const val CODE_LENGTH = 6
    }
}

/** El código se escribe sin importar mayúsculas, espacios ni guiones. */
internal fun normalizeCode(value: String): String = value.uppercase().filter { it.isLetterOrDigit() }
