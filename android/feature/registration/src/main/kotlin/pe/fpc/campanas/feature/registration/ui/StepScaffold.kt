package pe.fpc.campanas.feature.registration.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import pe.fpc.campanas.core.designsystem.component.FieldActionHeight
import pe.fpc.campanas.core.designsystem.component.HorizontalLine
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/** Estructura de cada paso: encabezado fijo, cuerpo desplazable y acciones al pie. */
@Composable
internal fun StepScaffold(
    header: @Composable () -> Unit,
    actions: @Composable () -> Unit,
    scrollState: ScrollState = rememberScrollState(),
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CampanasTheme.colors.surface)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding(),
    ) {
        header()
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(scrollState)
                .padding(horizontal = CampanasTheme.spacing.page, vertical = CampanasTheme.spacing.xxl),
            content = content,
        )
        actions()
    }
}

/**
 * Pie fijo del perfil de campo: la acción principal a todo el ancho, 56 dp, siempre en el
 * mismo lugar (zona del pulgar). Las secundarias van debajo, en una fila.
 */
@Composable
internal fun FieldActions(
    primary: String,
    onPrimary: () -> Unit,
    primaryEnabled: Boolean = true,
    loading: Boolean = false,
    secondary: @Composable RowScope.() -> Unit = {},
) {
    val spacing = CampanasTheme.spacing
    Column(Modifier.background(CampanasTheme.colors.surface)) {
        HorizontalLine(color = CampanasTheme.colors.outline)
        Column(
            verticalArrangement = Arrangement.spacedBy(spacing.xs),
            modifier = Modifier.padding(start = spacing.page, end = spacing.page, top = spacing.lg, bottom = spacing.md),
        ) {
            PrimaryButton(
                text = primary,
                onClick = onPrimary,
                enabled = primaryEnabled,
                loading = loading,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = FieldActionHeight),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(spacing.sm), content = secondary)
        }
    }
}

/** Solo dígitos, con un máximo de [max] caracteres (DNI, celular, edad, talla). */
internal class DigitsInput(private val max: Int) : InputTransformation {
    override fun TextFieldBuffer.transformInput() {
        val clean = asCharSequence().filter(Char::isDigit).take(max)
        if (clean.toString() != asCharSequence().toString()) replace(0, length, clean)
    }
}

/** Número decimal (peso): dígitos y un separador. */
internal object DecimalInput : InputTransformation {
    override fun TextFieldBuffer.transformInput() {
        val sb = StringBuilder()
        var separator = false
        for (c in asCharSequence()) {
            when {
                c.isDigit() -> sb.append(c)
                (c == '.' || c == ',') && !separator -> {
                    separator = true
                    sb.append('.')
                }
            }
        }
        val clean = sb.take(6)
        if (clean.toString() != asCharSequence().toString()) replace(0, length, clean)
    }
}
