package pe.fpc.campanas.core.designsystem.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import pe.fpc.campanas.core.designsystem.R

// Fuentes variables empaquetadas en la app (se trabaja offline). Una entrada por peso
// usado, para que el sistema elija el valor correcto del eje "wght".
@OptIn(ExperimentalTextApi::class)
private fun variableFamily(resId: Int, weights: List<FontWeight>) = FontFamily(
    weights.map { weight ->
        Font(
            resId = resId,
            weight = weight,
            variationSettings = FontVariation.Settings(FontVariation.weight(weight.weight)),
        )
    },
)

/** Onest, la fuente del sistema de diseño de fpc-front (`font-ds`). Pesos 400, 500 y 600. */
internal val Onest = variableFamily(
    R.font.onest_variable,
    listOf(FontWeight.Normal, FontWeight.Medium, FontWeight.SemiBold),
)

/** Escala tipográfica del front adaptada a móvil. Todos los tamaños en `sp`. */
@Immutable
data class CampanasTypography(
    /** Dígitos del OTP. */
    val displayLarge: TextStyle,
    /** Título de acceso. */
    val titleLarge: TextStyle,
    /** Título de pantalla y de hoja. */
    val titleMedium: TextStyle,
    /** Nombre de campaña, títulos de tarjeta. */
    val titleSmall: TextStyle,
    /** Números de KPI. */
    val metric: TextStyle,
    /** Texto del consentimiento. */
    val bodyLarge: TextStyle,
    /** Inputs y texto general. */
    val bodyMedium: TextStyle,
    /** Valores de datos y títulos de Item (14 medium). */
    val value: TextStyle,
    /** Texto de botones. */
    val button: TextStyle,
    /** Etiqueta de campo (13 medium). */
    val label: TextStyle,
    /** Texto secundario, metadatos, ayudas, errores (13). */
    val bodySmall: TextStyle,
    /** Chip, MetaTag, contadores (12 medium). */
    val caption: TextStyle,
    /** Mes de DateTile y notas mínimas (11). */
    val micro: TextStyle,
)

private fun onest(weight: FontWeight, size: Float, lineHeight: Float, tabular: Boolean = false) = TextStyle(
    fontFamily = Onest,
    fontWeight = weight,
    fontSize = size.sp,
    lineHeight = lineHeight.sp,
    fontFeatureSettings = if (tabular) "tnum" else null,
)

internal val DefaultCampanasTypography = CampanasTypography(
    displayLarge = onest(FontWeight.SemiBold, 22f, 28f, tabular = true),
    titleLarge = onest(FontWeight.SemiBold, 22f, 28f),
    titleMedium = onest(FontWeight.SemiBold, 20f, 26f),
    titleSmall = onest(FontWeight.SemiBold, 15f, 20f),
    metric = onest(FontWeight.SemiBold, 22f, 28f, tabular = true),
    bodyLarge = onest(FontWeight.Normal, 15f, 24f),
    bodyMedium = onest(FontWeight.Normal, 14f, 20f),
    value = onest(FontWeight.Medium, 14f, 20f),
    button = onest(FontWeight.Medium, 14f, 20f),
    label = onest(FontWeight.Medium, 13f, 18f),
    bodySmall = onest(FontWeight.Normal, 13f, 18f),
    caption = onest(FontWeight.Medium, 12f, 16f),
    micro = onest(FontWeight.Normal, 11f, 14f),
)

internal val LocalCampanasTypography = staticCompositionLocalOf { DefaultCampanasTypography }
