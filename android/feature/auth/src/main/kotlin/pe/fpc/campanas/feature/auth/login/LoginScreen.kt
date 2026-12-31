package pe.fpc.campanas.feature.auth.login

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicSecureTextField
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.BackCircle
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FieldErrorText
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.icon.FpcIcons

@Composable
fun LoginRoot(viewModel: LoginViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LoginScreen(state, viewModel.email, viewModel.password, viewModel.code, viewModel::onAction)
}

@Composable
fun LoginScreen(
    state: LoginState,
    email: TextFieldState,
    password: TextFieldState,
    code: TextFieldState,
    onAction: (LoginAction) -> Unit,
) {
    BackHandler(enabled = state.step == LoginStep.CODE) { onAction(LoginAction.OnBackToCredentials) }
    Column(
        Modifier
            .fillMaxSize()
            .background(Color.White)
            .systemBarsPadding()
            .imePadding(),
    ) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 16.dp).padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            if (state.step == LoginStep.CODE) {
                BackCircle({ onAction(LoginAction.OnBackToCredentials) })
            } else {
                Brand()
            }
        }
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = Fpc.Page, vertical = 20.dp),
        ) {
            when (state.step) {
                LoginStep.CREDENTIALS -> Credentials(state, email, password, onAction)
                LoginStep.CODE -> CodeStep(state, code, onAction)
            }
        }
        val enabled = when (state.step) {
            LoginStep.CREDENTIALS -> state.isOnline
            LoginStep.CODE -> normalizeCode(code.text.toString()).length == LoginViewModel.CODE_LENGTH
        }
        PillButton(
            text = if (state.step == LoginStep.CREDENTIALS) "Continuar" else "Verificar",
            onClick = { onAction(LoginAction.OnSubmit) },
            style = PillStyle.Primary,
            enabled = enabled,
            loading = state.isLoading,
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp),
        )
    }
}

@Composable
private fun Brand() {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(start = 8.dp)) {
        Box(Modifier.size(30.dp).clip(RoundedCornerShape(9.dp)).background(Fpc.Red), contentAlignment = Alignment.Center) {
            Icon(FpcIcons.Ribbon, null, tint = Color.White, modifier = Modifier.size(16.dp))
        }
        Spacer(Modifier.width(10.dp))
        Text("FPC · Campañas", style = Fpc.MetaStrong, color = Fpc.Text2)
    }
}

@Composable
private fun Credentials(state: LoginState, email: TextFieldState, password: TextFieldState, onAction: (LoginAction) -> Unit) {
    val passwordFocus = remember { FocusRequester() }
    var showPassword by rememberSaveable { mutableStateOf(false) }
    Text("Ingresa a tu cuenta", style = Fpc.Title, color = Fpc.Ink)
    Text(
        "Usa el correo y la contraseña que tienes en el portal de FPC.",
        style = Fpc.Body,
        color = Fpc.Text2,
        modifier = Modifier.padding(top = 10.dp),
    )
    val shape = RoundedCornerShape(14.dp)
    val error = state.emailError ?: state.passwordError
    Column(Modifier.padding(top = 26.dp).fillMaxWidth().border(1.dp, Fpc.LineStrong, shape)) {
        GroupedField(
            label = "Correo",
            state = email,
            bad = state.emailError != null,
            keyboard = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next, autoCorrectEnabled = false),
            onIme = { passwordFocus.requestFocus() },
        )
        Box(Modifier.fillMaxWidth().height(1.dp).background(Fpc.LineStrong))
        GroupedField(
            label = "Contraseña",
            state = password,
            bad = state.passwordError != null,
            secure = true,
            showSecret = showPassword,
            onToggleSecret = { showPassword = !showPassword },
            focus = passwordFocus,
            keyboard = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
            onIme = { onAction(LoginAction.OnSubmit) },
        )
    }
    if (error != null) FieldErrorText(error.asString())
    Row(Modifier.padding(top = 16.dp)) {
        Icon(FpcIcons.Signal, null, tint = Fpc.Text2, modifier = Modifier.size(16.dp).padding(top = 2.dp))
        Spacer(Modifier.width(8.dp))
        Text(
            if (state.isOnline) "Necesitas señal solo para ingresar. Después la app funciona sin conexión."
            else "Sin conexión. Para ingresar necesitas internet.",
            style = Fpc.Meta.copy(lineHeight = 20.sp),
            color = if (state.isOnline) Fpc.Text2 else Fpc.Error,
        )
    }
    if (state.showMockHint) Text("Modo de prueba: contraseña sepa2026 · código 8E5RBN", style = Fpc.Caption, color = Fpc.Text3, modifier = Modifier.padding(top = 14.dp))
}

@Composable
private fun GroupedField(
    label: String,
    state: TextFieldState,
    bad: Boolean,
    keyboard: KeyboardOptions,
    onIme: () -> Unit,
    focus: FocusRequester = remember { FocusRequester() },
    secure: Boolean = false,
    showSecret: Boolean = false,
    onToggleSecret: () -> Unit = {},
) {
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(14.dp)
    val ring = when {
        bad -> Modifier.border(2.dp, Fpc.Error, shape)
        focused -> Modifier.border(2.dp, Fpc.Ink, shape)
        else -> Modifier
    }
    val textStyle = TextStyle(fontSize = 16.sp, lineHeight = 22.sp, color = Fpc.Ink, fontFamily = Fpc.Body.fontFamily)
    Box(
        Modifier
            .fillMaxWidth()
            .then(ring)
            .clickable(interactionSource = null, indication = null) { focus.requestFocus() },
    ) {
        Column(Modifier.padding(start = 16.dp, end = if (secure) 96.dp else 16.dp, top = 10.dp, bottom = 9.dp)) {
            val empty = state.text.isEmpty()
            Text(label, style = if (empty && !focused) Fpc.Body else Fpc.Caption.copy(fontSize = 12.sp), color = Fpc.Text2)
            val mod = Modifier.fillMaxWidth().focusRequester(focus).onFocusChanged { focused = it.isFocused }
                .then(if (empty && !focused) Modifier.height(0.dp) else Modifier)
            if (secure) {
                BasicSecureTextField(
                    state = state,
                    modifier = mod,
                    textStyle = textStyle,
                    cursorBrush = SolidColor(Fpc.Red),
                    textObfuscationMode = if (showSecret) TextObfuscationMode.Visible else TextObfuscationMode.RevealLastTyped,
                    keyboardOptions = keyboard,
                    onKeyboardAction = { onIme() },
                )
            } else {
                BasicTextField(
                    state = state,
                    modifier = mod,
                    textStyle = textStyle,
                    cursorBrush = SolidColor(Fpc.Red),
                    lineLimits = TextFieldLineLimits.SingleLine,
                    keyboardOptions = keyboard,
                    onKeyboardAction = { onIme() },
                )
            }
        }
        if (secure) {
            Text(
                if (showSecret) "Ocultar" else "Mostrar",
                style = Fpc.MetaStrong.copy(textDecoration = TextDecoration.Underline),
                color = Fpc.Ink,
                modifier = Modifier
                    .align(Alignment.CenterEnd)
                    .padding(end = 8.dp)
                    .clickable(onClick = onToggleSecret)
                    .padding(8.dp),
            )
        }
    }
}

private val CodeInput = InputTransformation {
    val raw = asCharSequence().toString()
    val clean = raw.uppercase().filter { it.isLetterOrDigit() }.take(LoginViewModel.CODE_LENGTH)
    if (clean != raw) replace(0, length, clean)
}

@Composable
private fun CodeStep(state: LoginState, code: TextFieldState, onAction: (LoginAction) -> Unit) {
    val focus = remember { FocusRequester() }
    LaunchedEffect(Unit) { focus.requestFocus() }
    Text("Escribe el código de tu campaña", style = Fpc.Title, color = Fpc.Ink)
    Text("Te lo da tu coordinador. Lo ve en el portal de FPC, en la campaña.", style = Fpc.Body, color = Fpc.Text2, modifier = Modifier.padding(top = 10.dp))
    Row(
        Modifier.padding(top = 18.dp).fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Fpc.Soft).padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(34.dp).clip(CircleShape).background(Color.White), contentAlignment = Alignment.Center) {
            Text(state.email.take(1).uppercase(), style = Fpc.MetaStrong, color = Fpc.Ink)
        }
        Spacer(Modifier.width(12.dp))
        Text(state.email, style = Fpc.MetaStrong, color = Fpc.Ink, modifier = Modifier.weight(1f))
        Text(
            "Cambiar",
            style = Fpc.MetaStrong.copy(textDecoration = TextDecoration.Underline),
            color = Fpc.Ink,
            modifier = Modifier.clickable { onAction(LoginAction.OnBackToCredentials) }.padding(6.dp),
        )
    }
    var focused by remember { mutableStateOf(false) }
    BasicTextField(
        state = code,
        modifier = Modifier.padding(top = 26.dp).fillMaxWidth().focusRequester(focus).onFocusChanged { focused = it.isFocused },
        inputTransformation = CodeInput,
        keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Ascii,
            capitalization = KeyboardCapitalization.Characters,
            autoCorrectEnabled = false,
            imeAction = ImeAction.Done,
        ),
        onKeyboardAction = { onAction(LoginAction.OnSubmit) },
        lineLimits = TextFieldLineLimits.SingleLine,
        decorator = {
            val text = code.text.toString()
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                repeat(LoginViewModel.CODE_LENGTH) { i ->
                    val current = focused && i == text.length.coerceAtMost(LoginViewModel.CODE_LENGTH - 1)
                    val color = when {
                        state.codeError != null -> Fpc.Error
                        current -> Fpc.Ink
                        else -> Fpc.LineStrong
                    }
                    Box(
                        Modifier
                            .weight(1f)
                            .height(60.dp)
                            .border(if (current && state.codeError == null) 2.dp else 1.dp, color, RoundedCornerShape(14.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(text.getOrNull(i)?.toString().orEmpty(), style = Fpc.Big.copy(fontSize = 24.sp), color = Fpc.Ink, textAlign = TextAlign.Center)
                    }
                }
            }
        },
    )
    state.codeError?.let { FieldErrorText(it.asString()) }
    if (state.showMockHint) Text("Modo de prueba: código 8E5RBN", style = Fpc.Caption, color = Fpc.Text3, modifier = Modifier.padding(top = 14.dp))
}
