package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.FpcMotion

/**
 * Texto que cambia de estado solo, p. ej. «Enviando…» → «En línea · todo enviado». El texto
 * anterior sube y se desvanece y el nuevo llega desde abajo, 4 dp en 150 ms («Text states swap»
 * de transitions.dev). Así se nota que cambió, sin saltos.
 */
@Composable
fun SwapText(
    text: String,
    style: TextStyle,
    color: Color,
    modifier: Modifier = Modifier,
) {
    val reduced = CampanasTheme.reducedMotion
    val shift = with(LocalDensity.current) { 4.dp.roundToPx() }
    AnimatedContent(
        targetState = text,
        modifier = modifier,
        contentAlignment = Alignment.CenterStart,
        transitionSpec = {
            if (reduced) {
                fadeIn(snap()) togetherWith fadeOut(snap())
            } else {
                val spec = tween<Float>(FpcMotion.TEXT_SWAP, easing = FpcMotion.Ease)
                val move = tween<androidx.compose.ui.unit.IntOffset>(FpcMotion.TEXT_SWAP, easing = FpcMotion.Ease)
                (fadeIn(spec) + slideInVertically(move) { shift }) togetherWith
                    (fadeOut(spec) + slideOutVertically(move) { -shift }) using SizeTransform(clip = false)
            }
        },
        label = "swapText",
    ) { current ->
        Text(current, style = style, color = color)
    }
}
