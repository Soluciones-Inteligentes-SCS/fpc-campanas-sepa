package pe.fpc.campanas.core.designsystem.theme

import android.view.animation.PathInterpolator
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing

/**
 * Tiempos y curva de movimiento de la app, tomados de transitions.dev: una sola curva que sale
 * rápido y se asienta suave (`cubic-bezier(0.22, 1, 0.36, 1)`), con duraciones cortas. Con
 * «Reducir movimiento» del sistema activo se usa [CampanasTheme.reducedMotion] para no animar.
 */
object FpcMotion {
    /** Curva común a todas las transiciones. */
    val Ease: Easing = CubicBezierEasing(0.22f, 1f, 0.36f, 1f)

    /** La misma curva para animaciones de vistas (pantalla de inicio del sistema). */
    val EaseAndroid = PathInterpolator(0.22f, 1f, 0.36f, 1f)

    /** Entrar o salir de una pantalla (Page side-by-side). */
    const val PAGE = 250

    /** Lo que se va desaparece antes de que llegue lo nuevo, para no ver dos pantallas a la vez. */
    const val PAGE_EXIT = 150

    /** Fracción del ancho que se desplaza la pantalla: corto, se nota la dirección sin marear. */
    const val PAGE_SHIFT = 0.08f

    /** Cambio de pestaña y el indicador que la sigue (Tabs sliding). */
    const val TAB = 250

    /** Un texto que cambia de estado, p. ej. «Enviando…» → «Todo enviado» (Text states swap). */
    const val TEXT_SWAP = 150

    /** Botón: se hunde rápido al tocar y vuelve un poco más lento (Button press). */
    const val PRESS = 80
    const val RELEASE = 150

    /** El contenido real reemplaza al esqueleto de carga (Skeleton loader and reveal). */
    const val REVEAL = 250

    /** Filas que entran o salen de una lista (List row enter and exit). */
    const val ROW_ENTER = 250
    const val ROW_EXIT = 150
}
