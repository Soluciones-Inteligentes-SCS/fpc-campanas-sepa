package pe.fpc.campanas.feature.auth.pin

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.CampanasBottomSheet
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.LinkButton
import pe.fpc.campanas.core.designsystem.component.OtpField
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.component.QuietButton
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.feature.auth.AuthScaffold
import pe.fpc.campanas.feature.auth.R
import pe.fpc.campanas.feature.auth.shortDate
import kotlin.time.Instant

@Composable
fun PinRoot(mode: PinMode) {
    val viewModel: PinViewModel = koinViewModel(key = mode.name) { parametersOf(mode) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    PinScreen(state = state, pin = viewModel.pin, onAction = viewModel::onAction)
}

@Composable
fun PinScreen(state: PinState, pin: TextFieldState, onAction: (PinAction) -> Unit) {
    val spacing = CampanasTheme.spacing
    val focus = remember { FocusRequester() }
    LaunchedEffect(state.confirming) { runCatching { focus.requestFocus() } }

    val (title, subtitle) = when {
        state.mode == PinMode.UNLOCK -> (
            if (state.userName.isNotBlank()) stringResource(R.string.auth_pin_unlock_title, state.userName)
            else stringResource(R.string.auth_pin_unlock_title_anon)
            ) to stringResource(R.string.auth_pin_unlock_subtitle)
        state.confirming -> stringResource(R.string.auth_pin_confirm_title) to stringResource(R.string.auth_pin_confirm_subtitle)
        else -> stringResource(R.string.auth_pin_create_title) to stringResource(R.string.auth_pin_create_subtitle)
    }

    AuthScaffold(
        title = title,
        subtitle = subtitle,
        pinStepActive = true,
        showSteps = state.mode == PinMode.CREATE,
        showMockHint = false,
    ) {
        OtpField(
            state = pin,
            length = 4,
            label = stringResource(R.string.auth_pin_label),
            error = state.error?.asString(),
            enabled = !state.isWorking,
            masked = true,
            focusRequester = focus,
            modifier = Modifier.padding(bottom = spacing.field),
        )
        // Espacio fijo para el aviso de acceso: la pantalla no salta al llegar el dato.
        val access = accessText(state)
        if (access != null) {
            InlineAlert(
                text = access,
                tone = if (state.accessEnded) Tone.Amber else Tone.Gray,
                modifier = Modifier.padding(bottom = spacing.field),
            )
        }
        Spacer(Modifier.height(spacing.sm))
        when {
            state.mode == PinMode.CREATE && state.confirming -> LinkButton(
                text = stringResource(R.string.auth_pin_restart),
                onClick = { onAction(PinAction.OnRestart) },
                modifier = Modifier.align(Alignment.CenterHorizontally),
            )
            state.mode == PinMode.UNLOCK -> LinkButton(
                text = stringResource(R.string.auth_pin_forgot),
                onClick = { onAction(PinAction.OnForgot) },
                modifier = Modifier.align(Alignment.CenterHorizontally),
            )
        }
    }

    if (state.confirmSignOut) {
        CampanasBottomSheet(
            onDismissRequest = { onAction(PinAction.OnDismissSignOut) },
            title = stringResource(R.string.auth_signout_title),
            description = stringResource(R.string.auth_signout_body),
        ) {
            PrimaryButton(
                text = stringResource(R.string.auth_signout_confirm),
                onClick = { onAction(PinAction.OnSignOut) },
                modifier = Modifier.fillMaxWidth(),
            )
            QuietButton(
                text = stringResource(R.string.auth_signout_cancel),
                onClick = { onAction(PinAction.OnDismissSignOut) },
                modifier = Modifier.fillMaxWidth().padding(top = spacing.sm),
            )
        }
    }
}

@Composable
private fun accessText(state: PinState): String? {
    val until = state.accessUntil ?: return null
    val day = shortDate(until.toString())
    return if (state.accessEnded) stringResource(R.string.auth_pin_access_ended, day)
    else stringResource(R.string.auth_pin_access_until, day)
}

@Preview(showBackground = true, widthDp = 360, heightDp = 700)
@Composable
internal fun PinCreatePreview() {
    CampanasTheme {
        PinScreen(
            state = PinState(mode = PinMode.CREATE, accessUntil = Instant.parse("2026-12-27T04:59:59Z")),
            pin = TextFieldState("12"),
            onAction = {},
        )
    }
}

@Preview(showBackground = true, widthDp = 360, heightDp = 700)
@Composable
internal fun PinUnlockPreview() {
    CampanasTheme {
        PinScreen(
            state = PinState(
                mode = PinMode.UNLOCK,
                userName = "Rosa",
                error = UiText.Dynamic("PIN incorrecto. Le quedan 3 intentos."),
            ),
            pin = TextFieldState(),
            onAction = {},
        )
    }
}
