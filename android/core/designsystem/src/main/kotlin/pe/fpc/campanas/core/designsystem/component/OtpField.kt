package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldDecorator
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.then
import androidx.compose.foundation.text.input.maxLength
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/**
 * Código de verificación en [length] casillas. Es un solo campo de texto por debajo, así
 * que el pegado y el autocompletado del sistema (`SmsOtpCode`) funcionan sin lógica extra.
 * Solo acepta dígitos.
 */
@Composable
fun OtpField(
    state: TextFieldState,
    modifier: Modifier = Modifier,
    length: Int = 6,
    label: String? = null,
    error: String? = null,
    enabled: Boolean = true,
    onKeyboardAction: KeyboardActionHandler? = null,
    focusRequester: FocusRequester? = null,
    /** PIN: cada dígito se dibuja como un punto. */
    masked: Boolean = false,
) {
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val a11yLabel = label ?: stringResource(R.string.ds_otp_label, length)
    val transformation = remember(length) { DigitsOnly.then(InputTransformation.maxLength(length)) }

    FieldColumn(label = label, optional = false, error = error, helper = null, modifier = modifier) {
        BasicTextField(
            state = state,
            enabled = enabled,
            inputTransformation = transformation,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
            onKeyboardAction = onKeyboardAction,
            lineLimits = TextFieldLineLimits.SingleLine,
            interactionSource = interaction,
            // El texto real es invisible: lo dibujan las casillas.
            textStyle = TextStyle(color = Color.Transparent),
            cursorBrush = SolidColor(Color.Transparent),
            modifier = Modifier
                .fillMaxWidth()
                .then(if (focusRequester != null) Modifier.focusRequester(focusRequester) else Modifier)
                .semantics {
                    if (!masked) contentType = ContentType.SmsOtpCode
                    contentDescription = a11yLabel
                    if (error != null) error(error)
                },
            decorator = TextFieldDecorator { innerTextField ->
                Box {
                    // El campo real queda debajo, con tamaño mínimo, para recibir foco y texto.
                    Box(Modifier.width(1.dp).height(1.dp)) { innerTextField() }
                    OtpBoxes(
                        text = state.text.toString(),
                        length = length,
                        focused = focused,
                        error = error != null,
                        masked = masked,
                    )
                }
            },
        )
    }
}

@Composable
private fun OtpBoxes(text: String, length: Int, focused: Boolean, error: Boolean, masked: Boolean) {
    val c = CampanasTheme.colors
    val sizes = CampanasTheme.sizes
    val shape = CampanasTheme.shapes.item
    Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm)) {
        repeat(length) { index ->
            val digit = text.getOrNull(index)
            val isCurrent = focused && index == text.length.coerceAtMost(length - 1)
            val (border, background) = when {
                error -> c.danger to c.dangerContainer
                isCurrent -> c.inverseSurface to c.surface
                digit != null -> c.outlineStrong to c.surface
                else -> c.outlineStrong to c.surfaceSunken
            }
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .weight(1f)
                    .height(sizes.otpBoxHeight)
                    .focusRing(
                        color = if (isCurrent && !error) c.focusRing else Color.Transparent,
                        radius = CampanasTheme.radii.item,
                        width = sizes.focusRing,
                    )
                    .background(background, shape)
                    .border(sizes.borderThick, border, shape),
            ) {
                when {
                    digit != null -> Text(
                        text = if (masked) "●" else digit.toString(),
                        style = CampanasTheme.typography.displayLarge,
                        color = c.heading,
                        textAlign = TextAlign.Center,
                    )
                    isCurrent -> Box(
                        Modifier
                            .width(2.dp)
                            .height(24.dp)
                            .background(c.text),
                    )
                }
            }
        }
    }
}

private object DigitsOnly : InputTransformation {
    override fun TextFieldBuffer.transformInput() {
        val current = asCharSequence()
        if (current.any { !it.isDigit() }) {
            replace(0, length, current.filter(Char::isDigit))
        }
    }
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun OtpFieldPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(16.dp),
            modifier = Modifier.padding(22.dp),
        ) {
            OtpField(state = rememberTextFieldState("482"), label = "Código de verificación")
            OtpField(
                state = rememberTextFieldState("482911"),
                label = "Código de verificación",
                error = "El código no coincide. Le quedan 2 intentos.",
            )
        }
    }
}
