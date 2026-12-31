package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.FpcMotion
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/**
 * Acción principal del momento (`Button` brand del front): una por pantalla. Rellena en
 * [CampanasTheme.colors.primary], el rojo de la marca.
 */
@Composable
fun PrimaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    leadingIcon: ImageVector? = null,
) {
    val c = CampanasTheme.colors
    ButtonBase(
        text = text,
        onClick = onClick,
        modifier = modifier,
        enabled = enabled,
        loading = loading,
        leadingIcon = leadingIcon,
        colors = ButtonTone(container = c.primary, content = c.onPrimary, border = null),
    )
}

/** Crear algo nuevo (`Button` dark / `AddButton` del front). Oscuro. */
@Composable
fun DarkButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    leadingIcon: ImageVector? = null,
) {
    val c = CampanasTheme.colors
    ButtonBase(
        text = text,
        onClick = onClick,
        modifier = modifier,
        enabled = enabled,
        loading = loading,
        leadingIcon = leadingIcon,
        colors = ButtonTone(container = c.inverseSurface, content = c.onInverseSurface, border = null),
    )
}

/** Acción secundaria (`Button` outline del front): blanco con borde fino. */
@Composable
fun OutlineButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    leadingIcon: ImageVector? = null,
) {
    val c = CampanasTheme.colors
    ButtonBase(
        text = text,
        onClick = onClick,
        modifier = modifier,
        enabled = enabled,
        loading = loading,
        leadingIcon = leadingIcon,
        colors = ButtonTone(container = c.surface, content = c.text, border = c.outline),
    )
}

/** Acción discreta sin borde: Atrás, Cancelar, "No autorizo". */
@Composable
fun QuietButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    leadingIcon: ImageVector? = null,
) {
    val c = CampanasTheme.colors
    ButtonBase(
        text = text,
        onClick = onClick,
        modifier = modifier,
        enabled = enabled,
        loading = false,
        leadingIcon = leadingIcon,
        colors = ButtonTone(container = Color.Transparent, content = c.textSecondary, border = null),
    )
}

/**
 * Botón compacto dentro de tarjetas (consentimiento, acciones de un registro). Outline por
 * defecto; [filled] lo pinta oscuro.
 */
@Composable
fun SmallButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    filled: Boolean = false,
    leadingIcon: ImageVector? = null,
) {
    val c = CampanasTheme.colors
    val tone = if (filled) {
        ButtonTone(container = c.inverseSurface, content = c.onInverseSurface, border = null)
    } else {
        ButtonTone(container = c.surface, content = c.text, border = c.outline)
    }
    ButtonBase(
        text = text,
        onClick = onClick,
        modifier = modifier,
        enabled = enabled,
        loading = false,
        leadingIcon = leadingIcon,
        colors = tone,
        minHeight = CampanasTheme.sizes.smallButtonHeight,
        horizontalPadding = CampanasTheme.spacing.lg,
    )
}

/** Enlace de texto subrayado: "Reenviar código", "Borrar firma". */
@Composable
fun LinkButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    Surface(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.heightIn(min = 40.dp),
        color = Color.Transparent,
        contentColor = if (enabled) c.text else c.textTertiary,
        shape = CampanasTheme.shapes.small,
    ) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(horizontal = 4.dp)) {
            Text(
                text = text,
                style = CampanasTheme.typography.label.copy(
                    textDecoration = if (enabled) TextDecoration.Underline else TextDecoration.None,
                ),
            )
        }
    }
}

/** Botón de solo ícono (`IconButton` del front). Área táctil de 48 dp. */
@Composable
fun CampanasIconButton(
    icon: ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    Surface(
        onClick = onClick,
        enabled = enabled,
        shape = CampanasTheme.shapes.button,
        color = Color.Transparent,
        contentColor = CampanasTheme.colors.textSecondary,
        modifier = modifier
            .size(48.dp)
            .semantics { this.contentDescription = contentDescription },
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription = null, modifier = Modifier.size(CampanasTheme.sizes.icon))
        }
    }
}

/** Fila de acciones fija al pie: volver a la izquierda, continuar a la derecha. */
@Composable
fun ActionBar(
    modifier: Modifier = Modifier,
    content: @Composable RowScope.() -> Unit,
) {
    val spacing = CampanasTheme.spacing
    Surface(color = CampanasTheme.colors.surface, modifier = modifier) {
        Column {
            HorizontalLine(color = CampanasTheme.colors.outline)
            Row(
                horizontalArrangement = Arrangement.spacedBy(spacing.sm),
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(
                    start = spacing.page,
                    end = spacing.page,
                    top = spacing.lg,
                    bottom = spacing.lg,
                ),
                content = content,
            )
        }
    }
}

internal data class ButtonTone(val container: Color, val content: Color, val border: Color?)

/** Escala 0.97 al presionar (`active:scale-[0.97]` del front), salvo con movimiento reducido. */
@Composable
internal fun Modifier.pressScale(interaction: MutableInteractionSource): Modifier {
    val pressed by interaction.collectIsPressedAsState()
    val reduced = CampanasTheme.reducedMotion
    val scale by animateFloatAsState(
        targetValue = if (pressed && !reduced) 0.97f else 1f,
        // Se hunde rápido al tocar y vuelve un poco más lento (Button press de transitions.dev).
        animationSpec = when {
            reduced -> snap()
            pressed -> tween(FpcMotion.PRESS, easing = FpcMotion.Ease)
            else -> tween(FpcMotion.RELEASE, easing = FpcMotion.Ease)
        },
        label = "pressScale",
    )
    return graphicsLayer {
        scaleX = scale
        scaleY = scale
    }
}

@Composable
private fun ButtonBase(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier,
    enabled: Boolean,
    loading: Boolean,
    leadingIcon: ImageVector?,
    colors: ButtonTone,
    shape: Shape = CampanasTheme.shapes.button,
    minHeight: Dp = CampanasTheme.sizes.buttonHeight,
    horizontalPadding: Dp = CampanasTheme.spacing.xxl,
    textStyle: TextStyle = CampanasTheme.typography.button,
) {
    val loadingLabel = stringResource(R.string.ds_loading)
    val interaction = remember { MutableInteractionSource() }
    Surface(
        onClick = onClick,
        enabled = enabled && !loading,
        interactionSource = interaction,
        modifier = modifier
            .heightIn(min = minHeight)
            .pressScale(interaction)
            // Deshabilitado: el mismo botón al 50 % (`disabled:opacity-50` del front).
            .alpha(if (enabled) 1f else 0.5f)
            .semantics {
                role = Role.Button
                if (loading) contentDescription = "$text, $loadingLabel"
            },
        shape = shape,
        color = colors.container,
        contentColor = colors.content,
        border = colors.border?.let { BorderStroke(CampanasTheme.sizes.borderThin, it) },
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xs, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(PaddingValues(horizontal = horizontalPadding, vertical = CampanasTheme.spacing.md)),
        ) {
            if (loading) {
                CircularProgressIndicator(
                    color = colors.content,
                    strokeWidth = 2.dp,
                    modifier = Modifier.size(CampanasTheme.sizes.iconSmall),
                )
            } else if (leadingIcon != null) {
                Icon(leadingIcon, contentDescription = null, modifier = Modifier.size(CampanasTheme.sizes.iconSmall))
            }
            Text(text = text, style = textStyle, textAlign = TextAlign.Center)
        }
    }
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun ButtonsPreview() {
    CampanasTheme {
        Column(Modifier.background(CampanasTheme.colors.background)) {
            Column(
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.padding(16.dp),
            ) {
                PrimaryButton("Continuar", onClick = {}, modifier = Modifier.fillMaxWidth())
                PrimaryButton("Verificando", onClick = {}, loading = true, modifier = Modifier.fillMaxWidth())
                DarkButton("Nuevo registro", onClick = {}, leadingIcon = CampanasIcons.Plus, modifier = Modifier.fillMaxWidth())
                OutlineButton("Escanear formato", onClick = {}, modifier = Modifier.fillMaxWidth())
                PrimaryButton("Deshabilitado", onClick = {}, enabled = false, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    SmallButton("Firmar", onClick = {})
                    SmallButton("Editar", onClick = {}, filled = true)
                    LinkButton("Reenviar código", onClick = {})
                }
            }
            ActionBar {
                QuietButton("Atrás", onClick = {})
                PrimaryButton("Continuar", onClick = {}, modifier = Modifier.weight(1f))
            }
        }
    }
}
