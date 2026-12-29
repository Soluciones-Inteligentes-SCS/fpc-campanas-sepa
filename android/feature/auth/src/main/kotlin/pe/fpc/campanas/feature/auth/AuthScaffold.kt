package pe.fpc.campanas.feature.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.data.di.MockCredentials
import pe.fpc.campanas.core.designsystem.component.AuthHeader
import pe.fpc.campanas.core.designsystem.component.AuthStep
import pe.fpc.campanas.core.designsystem.component.LogoPlaceholder
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/** Estructura común del ingreso y del PIN: encabezado rojo y cuerpo desplazable. */
@Composable
internal fun AuthScaffold(
    title: String,
    subtitle: String,
    pinStepActive: Boolean,
    showMockHint: Boolean,
    showSteps: Boolean = true,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val spacing = CampanasTheme.spacing
    Column(
        modifier = modifier
            .fillMaxSize()
            .background(CampanasTheme.colors.surface)
            .imePadding()
            .verticalScroll(rememberScrollState()),
    ) {
        AuthHeader(
            title = title,
            subtitle = subtitle,
            steps = if (showSteps) {
                persistentListOf(
                    AuthStep(stringResource(R.string.auth_step_credentials), active = true),
                    AuthStep(stringResource(R.string.auth_step_pin), active = pinStepActive),
                )
            } else {
                persistentListOf()
            },
            logo = { LogoPlaceholder() },
        )
        Column(
            modifier = Modifier
                .navigationBarsPadding()
                .padding(start = spacing.auth, end = spacing.auth, top = 20.dp, bottom = 18.dp),
        ) {
            content()
            if (showMockHint) {
                Text(
                    text = stringResource(R.string.auth_mock_hint, MockCredentials.PASSWORD, MockCredentials.CODE),
                    style = CampanasTheme.typography.caption.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Normal),
                    color = CampanasTheme.colors.textTertiary,
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = spacing.xxl),
                )
            }
        }
    }
}
