package pe.fpc.campanas.core.designsystem.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** Escala de espaciado (dp). */
@Immutable
data class CampanasSpacing(
    val xxs: Dp = 4.dp,
    val xs: Dp = 6.dp,
    val sm: Dp = 8.dp,
    val md: Dp = 10.dp,
    val lg: Dp = 12.dp,
    val xl: Dp = 14.dp,
    val xxl: Dp = 16.dp,
    /** Relleno interior de las tarjetas de sección. */
    val card: Dp = 16.dp,
    /** Margen lateral de pantalla. */
    val page: Dp = 16.dp,
    /** Margen de las pantallas de acceso. */
    val auth: Dp = 22.dp,
    /** Separación vertical entre campos de formulario. */
    val field: Dp = 16.dp,
)

/** Radios del sistema de diseño de fpc-front (dp). */
@Immutable
data class CampanasRadii(
    /** MetaTag. */
    val xs: Dp = 6.dp,
    /** Botones, inputs, chips de opción, pestañas. */
    val control: Dp = 10.dp,
    /** InlineAlert, DateTile, íconos enmarcados. */
    val tile: Dp = 12.dp,
    /** Tarjeta interna (Item), estado vacío, toast. */
    val item: Dp = 14.dp,
    /** Tarjeta de sección. */
    val card: Dp = 20.dp,
    /** Esquinas superiores de las hojas modales. */
    val sheet: Dp = 20.dp,
    /** Esquinas inferiores del encabezado de acceso. */
    val hero: Dp = 24.dp,
)

/** Formas derivadas de [CampanasRadii]. */
@Immutable
data class CampanasShapes(
    val input: RoundedCornerShape,
    val button: RoundedCornerShape,
    /** Controles pequeños (SmallButton, chips de opción). */
    val small: RoundedCornerShape,
    val tile: RoundedCornerShape,
    val item: RoundedCornerShape,
    val card: RoundedCornerShape,
    val sheet: RoundedCornerShape,
    val pill: RoundedCornerShape,
)

internal fun CampanasRadii.toShapes() = CampanasShapes(
    input = RoundedCornerShape(control),
    button = RoundedCornerShape(control),
    small = RoundedCornerShape(control),
    tile = RoundedCornerShape(tile),
    item = RoundedCornerShape(item),
    card = RoundedCornerShape(card),
    sheet = RoundedCornerShape(topStart = sheet, topEnd = sheet),
    pill = RoundedCornerShape(percent = 50),
)

/** Tamaños fijos de controles (táctiles: mínimo 48 dp para las acciones principales). */
@Immutable
data class CampanasSizes(
    val buttonHeight: Dp = 48.dp,
    val smallButtonHeight: Dp = 40.dp,
    val inputHeight: Dp = 48.dp,
    val inputHeightProminent: Dp = 48.dp,
    val otpBoxHeight: Dp = 54.dp,
    val icon: Dp = 20.dp,
    val iconSmall: Dp = 18.dp,
    /** Lado de ToneIcon / IconTile. */
    val iconTile: Dp = 36.dp,
    val stepBar: Dp = 6.dp,
    val dot: Dp = 6.dp,
    val borderThin: Dp = 1.dp,
    val borderThick: Dp = 1.5.dp,
    val focusRing: Dp = 2.dp,
)

internal val LocalCampanasSpacing = staticCompositionLocalOf { CampanasSpacing() }
internal val LocalCampanasRadii = staticCompositionLocalOf { CampanasRadii() }
internal val LocalCampanasShapes = staticCompositionLocalOf { CampanasRadii().toShapes() }
internal val LocalCampanasSizes = staticCompositionLocalOf { CampanasSizes() }
