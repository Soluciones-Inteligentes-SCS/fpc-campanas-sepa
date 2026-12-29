package pe.fpc.campanas.feature.auth

import androidx.compose.runtime.Composable
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import pe.fpc.campanas.feature.auth.login.LoginScreenErrorPreview
import pe.fpc.campanas.feature.auth.login.LoginScreenPreview
import pe.fpc.campanas.feature.auth.pin.PinCreatePreview
import pe.fpc.campanas.feature.auth.pin.PinUnlockPreview

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w360dp-h760dp-xhdpi")
class AuthScreenshotTest {
    @get:Rule val compose = createComposeRule()

    private fun capture(name: String, content: @Composable () -> Unit) {
        compose.setContent(content)
        compose.onRoot().captureRoboImage("build/outputs/roborazzi/$name.png")
    }

    @Test fun login() = capture("login") { LoginScreenPreview() }
    @Test fun loginErrors() = capture("login_errors") { LoginScreenErrorPreview() }
    @Test fun pinCreate() = capture("pin_create") { PinCreatePreview() }
    @Test fun pinUnlock() = capture("pin_unlock") { PinUnlockPreview() }
}
