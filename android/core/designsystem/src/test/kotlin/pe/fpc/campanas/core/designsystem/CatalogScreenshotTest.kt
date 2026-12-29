package pe.fpc.campanas.core.designsystem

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
import pe.fpc.campanas.core.designsystem.component.ButtonsPreview
import pe.fpc.campanas.core.designsystem.component.CardsPreview
import pe.fpc.campanas.core.designsystem.component.DisplayPreview
import pe.fpc.campanas.core.designsystem.component.FeedbackPreview
import pe.fpc.campanas.core.designsystem.component.OtpFieldPreview
import pe.fpc.campanas.core.designsystem.component.RecordButtonPreview
import pe.fpc.campanas.core.designsystem.component.SelectionPreview
import pe.fpc.campanas.core.designsystem.component.SignaturePadPreview
import pe.fpc.campanas.core.designsystem.component.StepperPreview
import pe.fpc.campanas.core.designsystem.component.StructurePreview
import pe.fpc.campanas.core.designsystem.component.TextFieldsPreview

/** Capturas del catálogo del design system (JVM, sin dispositivo). */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w360dp-h800dp-xhdpi")
class CatalogScreenshotTest {

    @get:Rule
    val compose = createComposeRule()

    private fun capture(name: String, content: @Composable () -> Unit) {
        compose.setContent(content)
        compose.onRoot().captureRoboImage("build/outputs/roborazzi/$name.png")
    }

    @Test fun buttons() = capture("buttons") { ButtonsPreview() }
    @Test fun textFields() = capture("text_fields") { TextFieldsPreview() }
    @Test fun otp() = capture("otp") { OtpFieldPreview() }
    @Test fun selection() = capture("selection") { SelectionPreview() }
    @Test fun feedback() = capture("feedback") { FeedbackPreview() }
    @Test fun display() = capture("display") { DisplayPreview() }
    @Test fun cards() = capture("cards") { CardsPreview() }
    @Test fun structure() = capture("structure") { StructurePreview() }
    @Test fun stepper() = capture("stepper") { StepperPreview() }
    @Test fun recordButton() = capture("record_button") { RecordButtonPreview() }
    @Test fun signaturePad() = capture("signature_pad") { SignaturePadPreview() }
}
