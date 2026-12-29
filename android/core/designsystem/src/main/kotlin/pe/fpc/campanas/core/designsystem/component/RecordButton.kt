package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/**
 * Botón circular de micrófono para dictar la observación. Mientras graba cambia a danger y
 * late suavemente, salvo que el sistema tenga las animaciones desactivadas.
 */
@Composable
fun RecordButton(
    recording: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    val color = when {
        !enabled -> c.outline
        recording -> c.danger
        else -> c.primary
    }
    val pulse = recording && !CampanasTheme.reducedMotion
    val transition = rememberInfiniteTransition(label = "recordPulse")
    val scale by transition.animateFloat(
        initialValue = 1f,
        targetValue = if (pulse) 1.07f else 1f,
        animationSpec = infiniteRepeatable(tween(650), RepeatMode.Reverse),
        label = "recordScale",
    )
    val description = stringResource(if (recording) R.string.ds_record_stop else R.string.ds_record_start)

    Surface(
        onClick = onClick,
        enabled = enabled,
        shape = CircleShape,
        color = color,
        contentColor = if (enabled) c.onPrimary else c.textTertiary,
        modifier = modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .size(62.dp)
            .shadow(if (enabled) 6.dp else 0.dp, CircleShape, ambientColor = color, spotColor = color)
            .semantics { contentDescription = description },
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(CampanasIcons.Mic, contentDescription = null, modifier = Modifier.size(26.dp))
        }
    }
}

@Preview(showBackground = true)
@Composable
internal fun RecordButtonPreview() {
    CampanasTheme {
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.padding(18.dp)) {
            RecordButton(recording = false, onClick = {})
            RecordButton(recording = true, onClick = {})
            RecordButton(recording = false, onClick = {}, enabled = false)
        }
    }
}
