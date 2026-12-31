package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/**
 * Bloque gris que ocupa el lugar de un dato mientras se lee del teléfono. Late suave entre 100 %
 * y 50 % de opacidad cada segundo («Skeleton loader» de transitions.dev). Con «Reducir
 * movimiento» queda quieto. Se usa solo si la lectura tarda: lo normal es no llegar a verlo.
 */
@Composable
fun Skeleton(modifier: Modifier = Modifier, radius: Dp = 10.dp) {
    val alpha = if (CampanasTheme.reducedMotion) {
        1f
    } else {
        val pulse by rememberInfiniteTransition(label = "skeleton").animateFloat(
            initialValue = 1f,
            targetValue = 0.5f,
            animationSpec = infiniteRepeatable(tween(500, easing = FastOutSlowInEasing), RepeatMode.Reverse),
            label = "skeletonPulse",
        )
        pulse
    }
    Box(modifier.graphicsLayer { this.alpha = alpha }.background(Fpc.Soft, RoundedCornerShape(radius)))
}
