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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicSecureTextField
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.TextFieldDecorator
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/**
 * Campo de texto con etiqueta arriba y mensaje de error debajo.
 *
 * Usa [TextFieldState] (vive en el ViewModel) para evitar saltos de cursor.
 * [prominent] da el estilo de las pantallas de acceso: más alto, borde fuerte y halo al
 * enfocar.
 */
@Composable
fun CampanasTextField(
    state: TextFieldState,
    label: String?,
    modifier: Modifier = Modifier,
    placeholder: String? = null,
    optional: Boolean = false,
    error: String? = null,
    helper: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    prominent: Boolean = false,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    onKeyboardAction: KeyboardActionHandler? = null,
    inputTransformation: InputTransformation? = null,
    lineLimits: TextFieldLineLimits = TextFieldLineLimits.SingleLine,
    outputTransformation: OutputTransformation? = null,
) {
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    FieldColumn(label = label, optional = optional, error = error, helper = helper, modifier = modifier) {
        BasicTextField(
            state = state,
            enabled = enabled,
            readOnly = readOnly,
            textStyle = fieldTextStyle(prominent, enabled),
            keyboardOptions = keyboardOptions,
            onKeyboardAction = onKeyboardAction,
            inputTransformation = inputTransformation,
            outputTransformation = outputTransformation,
            lineLimits = lineLimits,
            interactionSource = interaction,
            cursorBrush = SolidColor(CampanasTheme.colors.text),
            modifier = Modifier
                .fillMaxWidth()
                .fieldSemantics(label, error),
            decorator = fieldDecorator(
                isEmpty = state.text.isEmpty(),
                placeholder = placeholder,
                focused = focused,
                error = error != null,
                enabled = enabled,
                prominent = prominent,
            ),
        )
    }
}

/** Variante para contraseñas: oculta el texto y desactiva sugerencias del teclado. */
@Composable
fun CampanasSecureTextField(
    state: TextFieldState,
    label: String?,
    modifier: Modifier = Modifier,
    placeholder: String? = null,
    error: String? = null,
    enabled: Boolean = true,
    prominent: Boolean = false,
    onKeyboardAction: KeyboardActionHandler? = null,
) {
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    FieldColumn(label = label, optional = false, error = error, helper = null, modifier = modifier) {
        BasicSecureTextField(
            state = state,
            enabled = enabled,
            textStyle = fieldTextStyle(prominent, enabled),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            onKeyboardAction = onKeyboardAction,
            interactionSource = interaction,
            cursorBrush = SolidColor(CampanasTheme.colors.text),
            modifier = Modifier
                .fillMaxWidth()
                .fieldSemantics(label, error),
            decorator = fieldDecorator(
                isEmpty = state.text.isEmpty(),
                placeholder = placeholder,
                focused = focused,
                error = error != null,
                enabled = enabled,
                prominent = prominent,
            ),
        )
    }
}

/**
 * Etiqueta de campo con marca "(opcional)". También sirve para grupos de chips. Con
 * [error] se pinta en rojo, como los obligatorios sin responder del front.
 */
@Composable
fun FieldLabel(text: String, modifier: Modifier = Modifier, optional: Boolean = false, error: Boolean = false) {
    val optionalText = stringResource(R.string.ds_optional)
    val tertiary = CampanasTheme.colors.textTertiary
    // Un solo texto: si la etiqueta es larga, "(opcional)" fluye a la línea siguiente entero.
    val label = if (!optional) {
        AnnotatedString(text)
    } else {
        buildAnnotatedString {
            append(text)
            append(' ')
            withStyle(SpanStyle(fontWeight = FontWeight.Normal, color = tertiary)) { append(optionalText) }
        }
    }
    Text(
        text = label,
        style = CampanasTheme.typography.label,
        color = if (error) CampanasTheme.colors.danger else CampanasTheme.colors.text,
        modifier = modifier,
    )
}

/** Mensaje de error de un campo o grupo. */
@Composable
fun FieldError(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text,
        style = CampanasTheme.typography.bodySmall,
        color = CampanasTheme.colors.danger,
        modifier = modifier.padding(top = 6.dp),
    )
}

/** Texto de ayuda gris, debajo de un campo o al pie de una lista. */
@Composable
fun Hint(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text,
        style = CampanasTheme.typography.bodySmall,
        color = CampanasTheme.colors.textSecondary,
        modifier = modifier,
    )
}

@Composable
internal fun FieldColumn(
    label: String?,
    optional: Boolean,
    error: String?,
    helper: String?,
    modifier: Modifier,
    field: @Composable () -> Unit,
) {
    Column(modifier = modifier) {
        if (label != null) {
            FieldLabel(text = label, optional = optional, error = error != null, modifier = Modifier.padding(bottom = 6.dp))
        }
        field()
        when {
            error != null -> FieldError(error)
            helper != null -> Hint(helper, modifier = Modifier.padding(top = 6.dp))
        }
    }
}

private fun Modifier.fieldSemantics(label: String?, error: String?) = semantics {
    if (label != null) contentDescription = label
    if (error != null) error(error)
}

@Composable
private fun fieldTextStyle(prominent: Boolean, enabled: Boolean) =
    CampanasTheme.typography.bodyMedium.copy(
        color = if (enabled) CampanasTheme.colors.text else CampanasTheme.colors.textTertiary,
        // Perfil de campo: 17 sp, legible con una mano y al sol (07 - Perfil de campo).
        fontSize = 17.sp,
    )

@Composable
private fun fieldDecorator(
    isEmpty: Boolean,
    placeholder: String?,
    focused: Boolean,
    error: Boolean,
    enabled: Boolean,
    prominent: Boolean,
): TextFieldDecorator {
    val c = CampanasTheme.colors
    val sizes = CampanasTheme.sizes
    val radius = CampanasTheme.radii.control
    // Como el front: borde fino y, al enfocar, un anillo oscuro suave (rojo si hay error).
    val borderColor = when {
        error -> c.danger
        focused -> c.outlineStrong
        else -> c.outline
    }
    val borderWidth = sizes.borderThin
    val minHeight = if (prominent) sizes.inputHeightProminent else sizes.inputHeight
    val ring = when {
        !focused -> Color.Transparent
        error -> c.danger.copy(alpha = 0.2f)
        else -> c.focusRing
    }
    val shape = androidx.compose.foundation.shape.RoundedCornerShape(radius)
    val placeholderStyle = fieldTextStyle(prominent, enabled).copy(color = c.textTertiary)
    return TextFieldDecorator { innerTextField ->
        Box(
            contentAlignment = Alignment.CenterStart,
            modifier = Modifier
                .focusRing(ring, radius, sizes.focusRing)
                .heightIn(min = minHeight)
                .background(if (enabled) c.surface else c.surfaceSunken, shape)
                .border(borderWidth, borderColor, shape)
                .padding(horizontal = 12.dp, vertical = 12.dp),
        ) {
            if (isEmpty && placeholder != null) {
                Text(text = placeholder, style = placeholderStyle)
            }
            innerTextField()
        }
    }
}

/** Halo exterior de foco, dibujado fuera de los límites sin ocupar espacio. */
internal fun Modifier.focusRing(color: Color, radius: Dp, width: Dp): Modifier =
    if (color == Color.Transparent) this
    else drawBehind {
        val w = width.toPx()
        val r = radius.toPx() + w / 2
        drawRoundRect(
            color = color,
            topLeft = Offset(-w / 2, -w / 2),
            size = Size(size.width + w, size.height + w),
            cornerRadius = CornerRadius(r, r),
            style = Stroke(width = w),
        )
    }

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun TextFieldsPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(14.dp),
            modifier = Modifier.padding(16.dp),
        ) {
            CampanasTextField(
                state = rememberTextFieldState(),
                label = "Nombres y apellidos",
                placeholder = "Como figura en el DNI",
            )
            CampanasTextField(
                state = rememberTextFieldState("1234"),
                label = "DNI",
                error = "El DNI debe tener 8 dígitos.",
            )
            CampanasTextField(
                state = rememberTextFieldState(),
                label = "Correo electrónico",
                optional = true,
                helper = "Para enviarle sus resultados.",
            )
            CampanasTextField(
                state = rememberTextFieldState("rosa.medina@fpc.org.pe"),
                label = "Correo institucional",
                prominent = true,
            )
            CampanasSecureTextField(
                state = rememberTextFieldState("sepa2026"),
                label = "Contraseña",
                prominent = true,
            )
        }
    }
}
