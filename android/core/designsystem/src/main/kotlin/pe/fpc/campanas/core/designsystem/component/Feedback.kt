package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/** Banda oscura que pide entregar el celular al beneficiario. */
@Composable
fun HandoverBanner(text: String, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Row(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.md),
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .fillMaxWidth()
            .background(c.inverseSurface, CampanasTheme.shapes.item)
            .padding(horizontal = 13.dp, vertical = 11.dp),
    ) {
        Icon(CampanasIcons.Handover, contentDescription = null, tint = c.onInverseSurface, modifier = Modifier.size(22.dp))
        Text(text = text, style = CampanasTheme.typography.label, color = c.onInverseSurface)
    }
}

/** Indicador En línea / Sin conexión del encabezado. */
@Composable
fun ConnectionPill(online: Boolean, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    val text = stringResource(if (online) R.string.ds_online else R.string.ds_offline)
    Surface(
        shape = CampanasTheme.shapes.pill,
        color = if (online) c.surface else c.warningContainer,
        border = BorderStroke(CampanasTheme.sizes.borderThin, if (online) c.outline else c.warningOutline),
        modifier = modifier.semantics { liveRegion = LiveRegionMode.Polite },
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
        ) {
            Box(
                Modifier
                    .size(CampanasTheme.sizes.dot)
                    .background(if (online) c.successFill else c.warningFill, CircleShape),
            )
            Text(text = text, style = CampanasTheme.typography.caption, color = if (online) c.text else c.warning)
        }
    }
}

/** Avance por tramos (`SegmentedProgress` del front): un segmento oscuro por paso hecho. */
@Composable
fun StepProgress(total: Int, completed: Int, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Row(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xxs),
        modifier = modifier
            .fillMaxWidth()
            .semantics {
                progressBarRangeInfo = ProgressBarRangeInfo(
                    current = completed.toFloat(),
                    range = 0f..total.toFloat(),
                    steps = (total - 1).coerceAtLeast(0),
                )
            },
    ) {
        repeat(total) { index ->
            Box(
                Modifier
                    .weight(1f)
                    .height(CampanasTheme.sizes.stepBar)
                    .background(if (index < completed) c.inverseSurface else c.outline, CampanasTheme.shapes.pill),
            )
        }
    }
}

/** Barra proporcional (`Bar` del front), p. ej. en la hoja de sincronización. [progress] entre 0 y 1. */
@Composable
fun LinearMeter(progress: Float, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    val clamped = progress.coerceIn(0f, 1f)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(CampanasTheme.sizes.stepBar)
            .background(c.outlineSoft, CampanasTheme.shapes.pill)
            .semantics { progressBarRangeInfo = ProgressBarRangeInfo(clamped, 0f..1f) },
    ) {
        Box(
            Modifier
                .fillMaxWidth(clamped)
                .height(CampanasTheme.sizes.stepBar)
                .background(c.inverseSurface, CampanasTheme.shapes.pill),
        )
    }
}

/** Host de mensajes breves (el "toast" de la demo). Va en el `snackbarHost` del Scaffold. */
@Composable
fun CampanasSnackbarHost(state: SnackbarHostState, modifier: Modifier = Modifier) {
    SnackbarHost(hostState = state, modifier = modifier) { data ->
        Snackbar(
            snackbarData = data,
            shape = CampanasTheme.shapes.item,
            containerColor = CampanasTheme.colors.inverseSurface,
            contentColor = CampanasTheme.colors.onInverseSurface,
            actionColor = CampanasTheme.colors.primaryContainerStrong,
            modifier = Modifier.padding(horizontal = CampanasTheme.spacing.xxl),
        )
    }
}

/** Separador de 1 dp. */
@Composable
fun HorizontalLine(modifier: Modifier = Modifier, color: Color = CampanasTheme.colors.outlineSoft) {
    Box(
        modifier
            .fillMaxWidth()
            .height(CampanasTheme.sizes.borderThin)
            .background(color),
    )
}

/** Borde punteado redondeado, dibujado sobre el contenido (CTA de sincronizar). */
internal fun Modifier.dashedBorder(color: Color, width: Dp, radius: Dp): Modifier = drawWithContent {
    drawContent()
    val w = width.toPx()
    val r = radius.toPx()
    drawRoundRect(
        color = color,
        topLeft = androidx.compose.ui.geometry.Offset(w / 2, w / 2),
        size = androidx.compose.ui.geometry.Size(size.width - w, size.height - w),
        cornerRadius = CornerRadius(r, r),
        style = Stroke(width = w, pathEffect = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 3.dp.toPx()))),
    )
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun FeedbackPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier
                .background(CampanasTheme.colors.background)
                .padding(16.dp),
        ) {
            HandoverBanner("Entregue el celular a la paciente para que lea y firme.")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ConnectionPill(online = true)
                ConnectionPill(online = false)
            }
            StepProgress(total = 5, completed = 2)
            LinearMeter(progress = 0.6f)
        }
    }
}
