package pe.fpc.campanas.feature.registration.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.insert
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import pe.fpc.campanas.core.designsystem.component.FieldErrorText
import pe.fpc.campanas.core.designsystem.component.Fpc
import kotlin.math.roundToInt

/** Encabezado de una tarjeta de pregunta: ícono, pregunta y explicación. */
@Composable
fun ColumnScope.QuestionHead(icon: ImageVector, title: String, subtitle: String?) {
    Icon(icon, null, tint = Fpc.Ink, modifier = Modifier.size(26.dp))
    Spacer(Modifier.height(18.dp))
    Text(title, style = Fpc.Title.copy(fontSize = 28.sp, lineHeight = 32.sp), color = Fpc.Ink)
    if (subtitle != null) Text(subtitle, style = Fpc.Body, color = Fpc.Text2, modifier = Modifier.padding(top = 8.dp))
    Spacer(Modifier.height(22.dp))
}

enum class InputKind { Text, Name, Digits, Phone }

private fun digitsOnly(max: Int) = InputTransformation {
    val raw = asCharSequence().toString()
    val clean = raw.filter { it.isDigit() }.take(max)
    if (clean != raw) replace(0, length, clean)
}

private fun textMax(max: Int) = InputTransformation {
    if (length > max) replace(max, length, "")
}

/** 987 654 321 */
private val PhoneGrouping = OutputTransformation {
    if (length > 6) insert(6, " ")
    if (length > 3) insert(3, " ")
}

/** Campo subrayado grande de la tarjeta. La tecla de acción del teclado pasa a la siguiente. */
@Composable
fun StepField(
    state: TextFieldState,
    kind: InputKind,
    placeholder: String,
    active: Boolean,
    error: String?,
    onNext: () -> Unit,
    maxLength: Int = 80,
    showCounter: Boolean = false,
) {
    val focus = remember { FocusRequester() }
    var focused by remember { mutableStateOf(false) }
    LaunchedEffect(active) { if (active) runCatching { focus.requestFocus() } }
    val keyboard = when (kind) {
        InputKind.Text -> KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Next)
        InputKind.Name -> KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next, autoCorrectEnabled = false)
        InputKind.Digits, InputKind.Phone -> KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Next)
    }
    val input = when (kind) {
        InputKind.Digits, InputKind.Phone -> digitsOnly(if (kind == InputKind.Phone) 9 else maxLength)
        else -> textMax(maxLength)
    }
    val style = TextStyle(fontFamily = Fpc.Body.fontFamily, fontSize = 22.sp, lineHeight = 28.sp, color = Fpc.Ink)
    Column(Modifier.fillMaxWidth()) {
        BasicTextField(
            state = state,
            modifier = Modifier.fillMaxWidth().focusRequester(focus).onFocusChanged { focused = it.isFocused },
            enabled = active,
            textStyle = style,
            cursorBrush = SolidColor(Fpc.Red),
            inputTransformation = input,
            outputTransformation = if (kind == InputKind.Phone) PhoneGrouping else null,
            keyboardOptions = keyboard,
            onKeyboardAction = { onNext() },
            lineLimits = TextFieldLineLimits.SingleLine,
            decorator = { inner ->
                Column {
                    Box(Modifier.padding(bottom = 10.dp)) {
                        if (state.text.isEmpty()) Text(placeholder, style = style, color = Fpc.Text3)
                        inner()
                    }
                    Box(
                        Modifier.fillMaxWidth().height(if (focused || error != null) 2.dp else 1.dp)
                            .background(if (error != null) Fpc.Error else if (focused) Fpc.Ink else Fpc.LineStrong),
                    )
                }
            },
        )
        if (error != null) {
            FieldErrorText(error)
        } else if (showCounter) {
            Text("${maxLength - state.text.length} caracteres disponibles", style = Fpc.Caption, color = Fpc.Text2, modifier = Modifier.padding(top = 10.dp))
        }
    }
}

/** Desplazamiento para el temblor de la tarjeta cuando un dato no es válido. */
@Composable
fun rememberShake(tick: Int): Animatable<Float, *> {
    val offset = remember { Animatable(0f) }
    LaunchedEffect(tick) {
        if (tick == 0) return@LaunchedEffect
        for (x in listOf(-14f, 12f, -6f, 0f)) offset.animateTo(x, tween(70))
    }
    return offset
}

fun Modifier.shake(offset: Animatable<Float, *>): Modifier = offset { IntOffset(offset.value.roundToInt(), 0) }
