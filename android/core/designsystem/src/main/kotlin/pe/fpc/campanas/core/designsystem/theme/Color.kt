package pe.fpc.campanas.core.designsystem.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Paleta cruda: la del sistema de diseño de fpc-front (`src/components/ds`), con los
 * neutros entibiados hacia el hue del rojo (OKLCH h=27) y los tonos armonizados en
 * luminosidad y saturación (ver `docs/design-system.md`). Solo la usa este módulo para
 * construir los tokens semánticos: las pantallas nunca la referencian.
 */
internal object CampanasPalette {
    // Rojo de marca: red-* de Tailwind v4, idéntico al front.
    val Red50 = Color(0xFFFEF2F2)
    val Red100 = Color(0xFFFFE2E2)
    val Red700 = Color(0xFFC10007)
    val Red800 = Color(0xFF9F0712)

    // Neutros cálidos (luminosidad de zinc, hue 27).
    val Neutral50 = Color(0xFFFBFAF9)
    val Neutral100 = Color(0xFFF6F3F3)
    val Neutral200 = Color(0xFFE8E3E3)
    val Neutral300 = Color(0xFFD9D3D2)
    val Neutral400 = Color(0xFFA79D9C)
    val Neutral500 = Color(0xFF756A69)
    val Neutral600 = Color(0xFF5A504F)
    val Neutral700 = Color(0xFF463D3C)
    val Neutral800 = Color(0xFF2C2625)
    val Neutral900 = Color(0xFF1C1716)

    /** El único fondo de pantalla (`#f6f6f6` del front, entibiado). */
    val Canvas = Color(0xFFF7F4F4)
    val White = Color(0xFFFFFFFF)

    val Scrim = Color(0x750C0808) // Neutral950 @ 46 %
}

/** Tokens semánticos de color. Toda la UI los lee desde [CampanasTheme.colors]. */
@Immutable
data class CampanasColors(
    /** Acción principal del momento. El rojo no se usa para seleccionar ni decorar. */
    val primary: Color,
    val onPrimary: Color,
    /** Estado presionado; texto rojo sobre [primaryContainer]. */
    val primaryStrong: Color,
    /** Fondo de lo urgente (Item destacado). */
    val primaryContainer: Color,
    /** Borde de lo urgente. */
    val primaryContainerStrong: Color,
    /** Texto sobre [primaryContainer]. */
    val onPrimaryContainer: Color,
    val heading: Color,
    val text: Color,
    /** Etiquetas, metadatos y ayudas. */
    val textSecondary: Color,
    /** Placeholders e íconos de apoyo; no para texto que deba leerse. */
    val textTertiary: Color,
    /** El único fondo de pantalla. */
    val background: Color,
    val surface: Color,
    /** Tarjeta interna (Item), estado vacío, casillas OTP vacías. */
    val surfaceSunken: Color,
    /** Superficie oscura: crear, selección, toast, aviso de entrega. */
    val inverseSurface: Color,
    val onInverseSurface: Color,
    val outline: Color,
    val outlineSoft: Color,
    /** Bordes punteados y de inputs destacados. */
    val outlineStrong: Color,
    val switchTrackOff: Color,
    /** Alias de [Tone.Green]: texto e íconos. */
    val success: Color,
    /** Rellenos de éxito: switch, jornada abierta. */
    val successFill: Color,
    val successContainer: Color,
    val successOutline: Color,
    /** Alias de [Tone.Amber]. */
    val warning: Color,
    val warningFill: Color,
    val warningContainer: Color,
    val warningOutline: Color,
    /** Alias de [Tone.Red] para errores de validación y fallos. */
    val danger: Color,
    val onDanger: Color,
    val dangerContainer: Color,
    val scrim: Color,
    /** Anillo de foco (oscuro suave, como el front). */
    val focusRing: Color,
)

internal val LightCampanasColors = with(CampanasPalette) {
    val green = DefaultToneColors.getValue(Tone.Green)
    val amber = DefaultToneColors.getValue(Tone.Amber)
    val red = DefaultToneColors.getValue(Tone.Red)
    CampanasColors(
        primary = Red700,
        onPrimary = White,
        primaryStrong = Red800,
        primaryContainer = Red50,
        primaryContainerStrong = Red100,
        onPrimaryContainer = Red800,
        heading = Neutral900,
        text = Neutral900,
        textSecondary = Neutral500,
        textTertiary = Neutral400,
        background = Canvas,
        surface = White,
        surfaceSunken = Neutral50,
        inverseSurface = Neutral900,
        onInverseSurface = White,
        outline = Neutral200,
        outlineSoft = Neutral100,
        outlineStrong = Neutral300,
        switchTrackOff = Neutral200,
        success = green.content,
        successFill = green.dot,
        successContainer = green.soft,
        successOutline = green.ring,
        warning = amber.content,
        warningFill = amber.dot,
        warningContainer = amber.soft,
        warningOutline = amber.ring,
        // Errores de validación con el rojo de marca, como `text-red-700` del front.
        danger = Red700,
        onDanger = White,
        dangerContainer = red.soft,
        scrim = Scrim,
        focusRing = Neutral900.copy(alpha = 0.2f),
    )
}

/**
 * Colores de respaldo para los tipos de cáncer del gráfico. En producción vienen del
 * catálogo; se usan cuando el catálogo no trae color. Son los `dot` de los tonos.
 */
object CancerTypeColors {
    private fun dot(tone: Tone) = DefaultToneColors.getValue(tone).dot

    val Mama = dot(Tone.Red)
    val CuelloUterino = dot(Tone.Amber)
    val Infantil = dot(Tone.Blue)
    val Prostata = dot(Tone.Green)
    val Colon = dot(Tone.Violet)
    val Piel = dot(Tone.Teal)

    /** Orden de asignación para tipos sin color propio. */
    val Fallback = listOf(Mama, CuelloUterino, Infantil, Prostata, Colon, Piel, dot(Tone.Indigo), dot(Tone.Rose))

    fun fallbackFor(index: Int): Color = Fallback[index.mod(Fallback.size)]
}

internal val LocalCampanasColors = staticCompositionLocalOf { LightCampanasColors }
