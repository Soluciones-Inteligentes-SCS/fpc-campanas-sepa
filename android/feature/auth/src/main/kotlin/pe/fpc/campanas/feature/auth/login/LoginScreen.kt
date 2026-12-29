package pe.fpc.campanas.feature.auth.login

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.CampanasSecureTextField
import pe.fpc.campanas.core.designsystem.component.CampanasTextField
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.feature.auth.AuthScaffold
import pe.fpc.campanas.feature.auth.R

@Composable
fun LoginRoot(viewModel: LoginViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    LoginScreen(
        state = state,
        email = viewModel.email,
        password = viewModel.password,
        code = viewModel.code,
        onAction = viewModel::onAction,
    )
}

@Composable
fun LoginScreen(
    state: LoginState,
    email: TextFieldState,
    password: TextFieldState,
    code: TextFieldState,
    onAction: (LoginAction) -> Unit,
) {
    val spacing = CampanasTheme.spacing
    AuthScaffold(
        title = stringResource(R.string.auth_login_title),
        subtitle = stringResource(R.string.auth_subtitle),
        pinStepActive = false,
        showMockHint = state.showMockHint,
    ) {
        if (!state.isOnline) {
            InlineAlert(
                text = stringResource(R.string.auth_offline),
                tone = Tone.Amber,
                modifier = Modifier.padding(bottom = spacing.xl),
            )
        }
        CampanasTextField(
            state = email,
            label = stringResource(R.string.auth_email_label),
            placeholder = stringResource(R.string.auth_email_placeholder),
            error = state.emailError?.asString(),
            prominent = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
            modifier = Modifier.padding(bottom = spacing.field),
        )
        CampanasSecureTextField(
            state = password,
            label = stringResource(R.string.auth_password_label),
            placeholder = stringResource(R.string.auth_password_placeholder),
            error = state.passwordError?.asString(),
            prominent = true,
            modifier = Modifier.padding(bottom = spacing.field),
        )
        CampanasTextField(
            state = code,
            label = stringResource(R.string.auth_code_label),
            placeholder = stringResource(R.string.auth_code_placeholder),
            helper = stringResource(R.string.auth_code_helper),
            error = state.codeError?.asString(),
            prominent = true,
            keyboardOptions = KeyboardOptions(
                capitalization = KeyboardCapitalization.Characters,
                keyboardType = KeyboardType.Ascii,
                autoCorrectEnabled = false,
                imeAction = ImeAction.Done,
            ),
            onKeyboardAction = { onAction(LoginAction.OnSubmit) },
            modifier = Modifier.padding(bottom = spacing.field),
        )
        if (state.formError != null) {
            InlineAlert(
                text = state.formError.asString(),
                tone = Tone.Red,
                modifier = Modifier.padding(bottom = spacing.field),
            )
        }
        PrimaryButton(
            text = stringResource(R.string.auth_continue),
            onClick = { onAction(LoginAction.OnSubmit) },
            loading = state.isLoading,
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(spacing.lg))
        Text(
            text = stringResource(R.string.auth_login_hint),
            style = CampanasTheme.typography.bodySmall,
            color = CampanasTheme.colors.textSecondary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

@Preview(showBackground = true, widthDp = 360, heightDp = 860)
@Composable
internal fun LoginScreenPreview() {
    CampanasTheme {
        LoginScreen(
            state = LoginState(showMockHint = true),
            email = TextFieldState("rosa.medina@fpc.org.pe"),
            password = TextFieldState(),
            code = TextFieldState("8E5RBN"),
            onAction = {},
        )
    }
}

@Preview(showBackground = true, widthDp = 360, heightDp = 860)
@Composable
internal fun LoginScreenErrorPreview() {
    CampanasTheme {
        LoginScreen(
            state = LoginState(
                isOnline = false,
                codeError = UiText.Dynamic("El código no es de ninguna campaña. Revíselo con su coordinador."),
                formError = UiText.Dynamic("Su acceso a «Caravana Norte» empieza el 18 dic."),
            ),
            email = TextFieldState("rosa.medina"),
            password = TextFieldState("123456"),
            code = TextFieldState("8E5RBX"),
            onAction = {},
        )
    }
}
