package pe.fpc.campanas.core.designsystem.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Tonos semánticos, los mismos de `tone.ts` en fpc-front. El rojo de marca
 * ([CampanasColors.primary]) se reserva para lo urgente y la acción principal; estos
 * tonos distinguen estados.
 */
enum class Tone {
    /** Hoy, urgente, falló. */
    Red,

    /** Pendiente, requiere atención. */
    Amber,

    /** Completado, vigente, sincronizado. */
    Green,

    /** Programado, en curso, derivado. */
    Blue,

    /** Etapa, charlas (sensibilización). */
    Violet,

    /** Anterior, neutro, no aplica. */
    Gray,

    /** Solo para distinguir secciones, sin significado de estado. */
    Teal,

    /** Solo para distinguir secciones, sin significado de estado. */
    Indigo,

    /** Solo para distinguir secciones, sin significado de estado. */
    Rose,
}

/**
 * Los cuatro colores de un tono, con la misma luminosidad y saturación OKLCH en todos los
 * hues para que se lean como una familia.
 */
@Immutable
data class ToneColors(
    /** Texto e ícono sobre [soft] (≥ 4.5:1). */
    val content: Color,
    /** Fondo suave: Chip, InlineAlert, ToneIcon. */
    val soft: Color,
    /** Punto de Status y rellenos. */
    val dot: Color,
    /** Borde fino. */
    val ring: Color,
)

/** Colores de cada [Tone]. Se leen con `CampanasTheme.tones[Tone.Green]`. */
@Immutable
class CampanasTones internal constructor(private val map: Map<Tone, ToneColors>) {
    operator fun get(tone: Tone): ToneColors = map.getValue(tone)
}

internal val DefaultToneColors: Map<Tone, ToneColors> = mapOf(
    Tone.Red to ToneColors(Color(0xFFA34942), Color(0xFFFFEFEC), Color(0xFFD86258), Color(0xFFFED7D1)),
    Tone.Amber to ToneColors(Color(0xFF945A00), Color(0xFFFDF1E5), Color(0xFFC57800), Color(0xFFF5DDC2)),
    Tone.Green to ToneColors(Color(0xFF187C49), Color(0xFFEAF8EE), Color(0xFF1EA662), Color(0xFFCBEBD4)),
    Tone.Blue to ToneColors(Color(0xFF0070A6), Color(0xFFE8F6FF), Color(0xFF0095DD), Color(0xFFC7E6FD)),
    Tone.Violet to ToneColors(Color(0xFF7457A3), Color(0xFFF5F1FF), Color(0xFF9B74D9), Color(0xFFE5DBFC)),
    Tone.Gray to ToneColors(Color(0xFF756A69), Color(0xFFF6F3F3), Color(0xFFA79D9C), Color(0xFFE8E3E3)),
    Tone.Teal to ToneColors(Color(0xFF007872), Color(0xFFE5F8F6), Color(0xFF00A7A0), Color(0xFFC0EBE8)),
    Tone.Indigo to ToneColors(Color(0xFF5661AD), Color(0xFFEFF3FF), Color(0xFF7382E6), Color(0xFFD8E0FF)),
    Tone.Rose to ToneColors(Color(0xFFA04760), Color(0xFFFFEEF1), Color(0xFFD46080), Color(0xFFFDD6DD)),
)

internal val LocalCampanasTones = staticCompositionLocalOf { CampanasTones(DefaultToneColors) }
