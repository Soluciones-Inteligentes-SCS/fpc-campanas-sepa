package pe.fpc.campanas.core.designsystem.theme

import android.provider.Settings
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInspectionMode

/**
 * Tema de la app. Solo hay tema claro en el MVP (P30): los tokens están separados en
 * [CampanasColors] para poder agregar un esquema oscuro sin tocar las pantallas.
 */
@Composable
fun CampanasTheme(content: @Composable () -> Unit) {
    val colors = LightCampanasColors
    val typography = DefaultCampanasTypography
    val radii = CampanasRadii()
    val reducedMotion = rememberSystemReducedMotion()

    CompositionLocalProvider(
        LocalCampanasColors provides colors,
        LocalCampanasTones provides CampanasTones(DefaultToneColors),
        LocalCampanasTypography provides typography,
        LocalCampanasSpacing provides CampanasSpacing(),
        LocalCampanasRadii provides radii,
        LocalCampanasShapes provides radii.toShapes(),
        LocalCampanasSizes provides CampanasSizes(),
        LocalReducedMotion provides reducedMotion,
    ) {
        MaterialTheme(
            colorScheme = colors.toMaterialColorScheme(),
            typography = typography.toMaterialTypography(),
            shapes = radii.toMaterialShapes(),
        ) {
            CompositionLocalProvider(
                LocalTextSelectionColors provides TextSelectionColors(
                    handleColor = colors.primary,
                    backgroundColor = colors.primary.copy(alpha = 0.24f),
                ),
                content = content,
            )
        }
    }
}

/** Acceso a los tokens desde cualquier composable: `CampanasTheme.colors.primary`. */
object CampanasTheme {
    val colors: CampanasColors
        @Composable @ReadOnlyComposable get() = LocalCampanasColors.current
    /** Colores de cada [Tone]: `CampanasTheme.tones[Tone.Green].soft`. */
    val tones: CampanasTones
        @Composable @ReadOnlyComposable get() = LocalCampanasTones.current
    val typography: CampanasTypography
        @Composable @ReadOnlyComposable get() = LocalCampanasTypography.current
    val spacing: CampanasSpacing
        @Composable @ReadOnlyComposable get() = LocalCampanasSpacing.current
    val radii: CampanasRadii
        @Composable @ReadOnlyComposable get() = LocalCampanasRadii.current
    val shapes: CampanasShapes
        @Composable @ReadOnlyComposable get() = LocalCampanasShapes.current
    val sizes: CampanasSizes
        @Composable @ReadOnlyComposable get() = LocalCampanasSizes.current

    /** `true` si el usuario desactivó las animaciones del sistema. */
    val reducedMotion: Boolean
        @Composable @ReadOnlyComposable get() = LocalReducedMotion.current
}

internal val LocalReducedMotion = staticCompositionLocalOf { false }

@Composable
private fun rememberSystemReducedMotion(): Boolean {
    if (LocalInspectionMode.current) return false
    val resolver = LocalContext.current.contentResolver
    return remember(resolver) {
        Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
}

// Mapeo a Material 3 para que los componentes M3 usados directamente sean coherentes.
private fun CampanasColors.toMaterialColorScheme(): ColorScheme = lightColorScheme(
    primary = primary,
    onPrimary = onPrimary,
    primaryContainer = primaryContainer,
    onPrimaryContainer = onPrimaryContainer,
    inversePrimary = primaryContainerStrong,
    secondary = primaryStrong,
    onSecondary = onPrimary,
    secondaryContainer = primaryContainerStrong,
    onSecondaryContainer = onPrimaryContainer,
    tertiary = success,
    onTertiary = onPrimary,
    tertiaryContainer = successContainer,
    onTertiaryContainer = success,
    background = background,
    onBackground = text,
    surface = surface,
    onSurface = text,
    surfaceVariant = outlineSoft,
    onSurfaceVariant = textSecondary,
    surfaceTint = surface,
    inverseSurface = inverseSurface,
    inverseOnSurface = onInverseSurface,
    error = danger,
    onError = onDanger,
    errorContainer = dangerContainer,
    onErrorContainer = danger,
    outline = outline,
    outlineVariant = outlineSoft,
    scrim = scrim,
    surfaceBright = surface,
    surfaceDim = background,
    surfaceContainerLowest = surface,
    surfaceContainerLow = surface,
    surfaceContainer = surface,
    surfaceContainerHigh = surface,
    surfaceContainerHighest = outlineSoft,
)

private fun CampanasTypography.toMaterialTypography(): Typography = Typography(
    displayLarge = displayLarge,
    displayMedium = displayLarge,
    displaySmall = displayLarge,
    headlineLarge = titleLarge,
    headlineMedium = titleLarge,
    headlineSmall = titleMedium,
    titleLarge = titleLarge,
    titleMedium = titleMedium,
    titleSmall = titleSmall,
    bodyLarge = bodyLarge,
    bodyMedium = bodyMedium,
    bodySmall = bodySmall,
    labelLarge = button,
    labelMedium = label,
    labelSmall = caption,
)

private fun CampanasRadii.toMaterialShapes(): Shapes = Shapes(
    extraSmall = RoundedCornerShape(xs),
    small = RoundedCornerShape(control),
    medium = RoundedCornerShape(tile),
    large = RoundedCornerShape(item),
    extraLarge = RoundedCornerShape(sheet),
)
