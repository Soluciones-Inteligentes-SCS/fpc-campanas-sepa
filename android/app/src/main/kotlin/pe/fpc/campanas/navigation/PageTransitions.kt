package pe.fpc.campanas.navigation

import androidx.compose.animation.ContentTransform
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import pe.fpc.campanas.core.designsystem.theme.FpcMotion

/*
 * Entrar y salir de pantallas, según «Page side-by-side» de transitions.dev: la pantalla nueva
 * llega desde un poco a la derecha mientras aparece, y la anterior se corre un poco a la
 * izquierda mientras se desvanece. Al volver, al revés. El desplazamiento es corto (8 % del
 * ancho): indica la dirección sin arrastrar la pantalla entera. Sin «Reducir movimiento», solo
 * un fundido breve.
 */

/** Ir hacia adelante: abrir una ficha, el registro, una sección. */
internal fun pageForward(reduced: Boolean): ContentTransform = page(direction = 1, reduced)

/** Volver: atrás, gesto de volver o guardar y regresar. */
internal fun pageBack(reduced: Boolean): ContentTransform = page(direction = -1, reduced)

private fun page(direction: Int, reduced: Boolean): ContentTransform {
    if (reduced) return fadeIn(tween(FpcMotion.TEXT_SWAP)) togetherWith fadeOut(tween(FpcMotion.TEXT_SWAP))
    val enter = tween<Float>(FpcMotion.PAGE, easing = FpcMotion.Ease)
    val exit = tween<Float>(FpcMotion.PAGE_EXIT, easing = FpcMotion.Ease)
    val slide = tween<androidx.compose.ui.unit.IntOffset>(FpcMotion.PAGE, easing = FpcMotion.Ease)
    return (slideInHorizontally(slide) { (it * FpcMotion.PAGE_SHIFT * direction).toInt() } + fadeIn(enter)) togetherWith
        (slideOutHorizontally(slide) { -(it * FpcMotion.PAGE_SHIFT * direction).toInt() } + fadeOut(exit))
}
