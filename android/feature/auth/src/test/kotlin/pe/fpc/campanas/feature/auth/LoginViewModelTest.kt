package pe.fpc.campanas.feature.auth

import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.di.BackendConfig
import pe.fpc.campanas.core.data.repository.AuthError
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.feature.auth.login.LoginAction
import pe.fpc.campanas.feature.auth.login.LoginStep
import pe.fpc.campanas.feature.auth.login.LoginViewModel
import pe.fpc.campanas.feature.auth.login.normalizeCode
import kotlin.time.Instant

@OptIn(ExperimentalCoroutinesApi::class)
class LoginViewModelTest {

    private val auth = FakeAuthRepository()

    @Before fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @After fun tearDown() = Dispatchers.resetMain()

    private fun viewModel() = LoginViewModel(auth, OnlineConnectivity, BackendConfig(isMock = true))

    private fun UiText?.id() = (this as? UiText.Resource)?.id

    private fun LoginViewModel.credentials(email: String = "rosa.medina", password: String = "sepa2026") {
        this.email.setTextAndPlaceCursorAtEnd(email)
        this.password.setTextAndPlaceCursorAtEnd(password)
    }

    @Test
    fun invalidFieldsShowErrorsAndDoNotCallBackend() = runTest {
        val vm = viewModel()
        vm.credentials("ro", "123")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(R.string.auth_error_email, vm.state.value.emailError.id())
        assertEquals(R.string.auth_error_password, vm.state.value.passwordError.id())
        assertEquals(0, auth.loginCalls)
    }

    @Test
    fun firstStepSendsNoCode() = runTest {
        val vm = viewModel()
        vm.credentials(" rosa.medina ")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals("rosa.medina", auth.lastEmail)
        assertNull(auth.lastCode)
    }

    @Test
    fun codeRequiredMovesToCodeStepAndSendsNormalizedCode() = runTest {
        auth.loginResult = Result.Failure(AuthError.AccessCodeRequired)
        val vm = viewModel()
        vm.credentials()
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(LoginStep.CODE, vm.state.value.step)
        assertEquals("rosa.medina", vm.state.value.email)

        auth.loginResult = Result.Success(Unit)
        vm.code.setTextAndPlaceCursorAtEnd("8e5-rbn ")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals("8E5RBN", auth.lastCode)
        assertNull(vm.state.value.codeError)
    }

    @Test
    fun incompleteCodeIsNotSent() = runTest {
        auth.loginResult = Result.Failure(AuthError.AccessCodeRequired)
        val vm = viewModel()
        vm.credentials()
        vm.onAction(LoginAction.OnSubmit)
        val calls = auth.loginCalls
        vm.code.setTextAndPlaceCursorAtEnd("8E5")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(calls, auth.loginCalls)
    }

    @Test
    fun invalidCodeStaysOnCodeStepWithError() = runTest {
        auth.loginResult = Result.Failure(AuthError.AccessCodeRequired)
        val vm = viewModel()
        vm.credentials()
        vm.onAction(LoginAction.OnSubmit)
        auth.loginResult = Result.Failure(AuthError.AccessCodeInvalid)
        vm.code.setTextAndPlaceCursorAtEnd("XXXXXX")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(LoginStep.CODE, vm.state.value.step)
        assertEquals(R.string.auth_error_code_invalid, vm.state.value.codeError.id())
    }

    @Test
    fun rejectedCredentialsStayOnFirstStepAndClearPassword() = runTest {
        auth.loginResult = Result.Failure(AuthError.InvalidCredentials)
        val vm = viewModel()
        vm.credentials("rosa.medina@fpc.org.pe", "incorrecta")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(LoginStep.CREDENTIALS, vm.state.value.step)
        assertEquals(R.string.auth_error_credentials, vm.state.value.passwordError.id())
        assertEquals("", vm.password.text.toString())
    }

    @Test
    fun backToCredentialsClearsCode() = runTest {
        auth.loginResult = Result.Failure(AuthError.AccessCodeRequired)
        val vm = viewModel()
        vm.credentials()
        vm.onAction(LoginAction.OnSubmit)
        vm.code.setTextAndPlaceCursorAtEnd("8E5")
        vm.onAction(LoginAction.OnBackToCredentials)
        assertEquals(LoginStep.CREDENTIALS, vm.state.value.step)
        assertEquals("", vm.code.text.toString())
    }

    @Test
    fun normalizeCodeIgnoresCaseSpacesAndDashes() {
        assertEquals("8E5RBN", normalizeCode(" 8e5 - rbn"))
    }
}

private object OnlineConnectivity : ConnectivityObserver {
    override val isOnline = MutableStateFlow(true)
    override fun isOnlineNow() = true
}

private class FakeAuthRepository : AuthRepository {
    override val currentUser = MutableStateFlow<User?>(null)
    override val accessUntil = MutableStateFlow<Instant?>(null)
    var loginResult: EmptyResult<AuthError> = Result.Success(Unit)
    var loginCalls = 0
    var lastEmail: String? = null
    var lastCode: String? = null

    override suspend fun login(email: String, password: String, accessCode: String?): EmptyResult<AuthError> {
        loginCalls++
        lastEmail = email
        lastCode = accessCode
        return loginResult
    }

    override suspend fun logout() = Unit
}
