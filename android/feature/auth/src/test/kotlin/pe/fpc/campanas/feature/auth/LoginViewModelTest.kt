package pe.fpc.campanas.feature.auth

import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.snapshots.Snapshot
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
import pe.fpc.campanas.core.data.repository.LockState
import pe.fpc.campanas.core.data.repository.PinCheck
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.feature.auth.login.LoginAction
import pe.fpc.campanas.feature.auth.login.LoginViewModel
import pe.fpc.campanas.feature.auth.login.normalizeCode
import pe.fpc.campanas.feature.auth.pin.PinMode
import pe.fpc.campanas.feature.auth.pin.PinViewModel
import kotlin.time.Instant

@OptIn(ExperimentalCoroutinesApi::class)
class LoginViewModelTest {

    private val auth = FakeAuthRepository()

    @Before fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @After fun tearDown() = Dispatchers.resetMain()

    private fun viewModel() = LoginViewModel(auth, OnlineConnectivity, BackendConfig(isMock = true))

    private fun UiText?.id() = (this as? UiText.Resource)?.id

    @Test
    fun invalidFieldsShowErrorsAndDoNotCallBackend() = runTest {
        val vm = viewModel()
        vm.email.setTextAndPlaceCursorAtEnd("ro")
        vm.password.setTextAndPlaceCursorAtEnd("123")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(R.string.auth_error_email, vm.state.value.emailError.id())
        assertEquals(R.string.auth_error_password, vm.state.value.passwordError.id())
        assertEquals(0, auth.loginCalls)
    }

    @Test
    fun sendsUserPasswordAndNormalizedCode() = runTest {
        val vm = viewModel()
        vm.email.setTextAndPlaceCursorAtEnd(" rosa.medina ")
        vm.password.setTextAndPlaceCursorAtEnd("sepa2026")
        vm.code.setTextAndPlaceCursorAtEnd("8e5-rbn ")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals("rosa.medina", auth.lastEmail)
        assertEquals("8E5RBN", auth.lastCode)
        assertNull(vm.state.value.formError)
    }

    @Test
    fun emptyCodeIsSentAsEmptyForPermanentAccess() = runTest {
        val vm = viewModel()
        vm.email.setTextAndPlaceCursorAtEnd("rosa.medina")
        vm.password.setTextAndPlaceCursorAtEnd("sepa2026")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals("", auth.lastCode)
    }

    @Test
    fun codeErrorsGoUnderTheCodeField() = runTest {
        auth.loginResult = Result.Failure(AuthError.AccessCodeInvalid)
        val vm = viewModel()
        vm.email.setTextAndPlaceCursorAtEnd("rosa.medina")
        vm.password.setTextAndPlaceCursorAtEnd("sepa2026")
        vm.code.setTextAndPlaceCursorAtEnd("XXXXXX")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(R.string.auth_error_code_invalid, vm.state.value.codeError.id())
        assertNull(vm.state.value.formError)
    }

    @Test
    fun rejectedCredentialsShowFormError() = runTest {
        auth.loginResult = Result.Failure(AuthError.InvalidCredentials)
        val vm = viewModel()
        vm.email.setTextAndPlaceCursorAtEnd("rosa.medina@fpc.org.pe")
        vm.password.setTextAndPlaceCursorAtEnd("incorrecta")
        vm.onAction(LoginAction.OnSubmit)
        assertEquals(R.string.auth_error_credentials, vm.state.value.formError.id())
    }

    @Test
    fun normalizeCodeIgnoresCaseSpacesAndDashes() {
        assertEquals("8E5RBN", normalizeCode(" 8e5 - rbn"))
    }

    @Test
    fun createPinAsksTwiceAndRejectsMismatch() = runTest {
        val vm = PinViewModel(PinMode.CREATE, auth)
        vm.typePin("2580")
        assertEquals(true, vm.state.value.confirming)
        vm.typePin("2581")
        assertEquals(false, vm.state.value.confirming)
        assertEquals(R.string.auth_pin_error_mismatch, vm.state.value.error.id())
        assertNull(auth.createdPin)

        vm.typePin("2580")
        vm.typePin("2580")
        assertEquals("2580", auth.createdPin)
    }

    @Test
    fun createPinRejectsObviousPins() = runTest {
        val vm = PinViewModel(PinMode.CREATE, auth)
        vm.typePin("1234")
        assertEquals(false, vm.state.value.confirming)
        assertEquals(R.string.auth_pin_error_weak, vm.state.value.error.id())
    }

    @Test
    fun wrongPinShowsAttemptsLeft() = runTest {
        auth.unlockResult = PinCheck.Wrong(3)
        val vm = PinViewModel(PinMode.UNLOCK, auth)
        vm.typePin("0909")
        val error = vm.state.value.error as UiText.Plural
        assertEquals(R.plurals.auth_pin_error_wrong, error.id)
        assertEquals(3, error.count)
        assertEquals("", vm.pin.text.toString())
    }
}

/** En la app, Compose aplica el snapshot en cada cuadro; aquí se aplica a mano. */
private fun PinViewModel.typePin(value: String) {
    Snapshot.sendApplyNotifications() // lo que limpió el ViewModel, como en un cuadro nuevo
    pin.setTextAndPlaceCursorAtEnd(value)
    Snapshot.sendApplyNotifications()
}

private object OnlineConnectivity : ConnectivityObserver {
    override val isOnline = MutableStateFlow(true)
    override fun isOnlineNow() = true
}

private class FakeAuthRepository : AuthRepository {
    override val currentUser = MutableStateFlow<User?>(null)
    override val lock = MutableStateFlow(LockState.NO_PIN)
    override val accessUntil = MutableStateFlow<Instant?>(null)
    var loginResult: EmptyResult<AuthError> = Result.Success(Unit)
    var unlockResult: PinCheck = PinCheck.Ok
    var loginCalls = 0
    var lastEmail: String? = null
    var lastCode: String? = null
    var createdPin: String? = null

    override suspend fun login(email: String, password: String, accessCode: String?): EmptyResult<AuthError> {
        loginCalls++
        lastEmail = email
        lastCode = accessCode
        return loginResult
    }

    override suspend fun createPin(pin: String) {
        createdPin = pin
    }

    override suspend fun unlock(pin: String): PinCheck = unlockResult
    override suspend fun logout() = Unit
}
