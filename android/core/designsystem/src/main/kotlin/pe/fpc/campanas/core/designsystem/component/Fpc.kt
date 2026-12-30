package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Onest

/*
 * Componentes de la propuesta diseñada en Lienzo (proyecto fpc-campanas): fondo blanco,
 * títulos grandes, botones píldora con borde fino y el rojo solo en la acción principal.
 */

/** Tokens de la propuesta. */
object Fpc {
    val Ink = Color(0xFF1C1716)
    val Text2 = Color(0xFF756A69)
    val Text3 = Color(0xFFA79D9C)
    val Line = Color(0xFFE8E3E3)
    val LineStrong = Color(0xFFD9D3D2)
    val Soft = Color(0xFFF6F3F3)
    val Warm = Color(0xFFF7F4F4)
    val Red = Color(0xFFC10007)
    val RedSoft = Color(0xFFFDE8E8)
    val RedText = Color(0xFF9F0712)
    val Amber = Color(0xFFC98A00)
    val AmberSoft = Color(0xFFFDF1E5)
    val AmberText = Color(0xFF8A5A00)
    val Green = Color(0xFF2F7D4F)
    val GreenSoft = Color(0xFFE7F2EA)
    val Error = Color(0xFFB3261E)

    val Page: Dp = 24.dp
    val CardRadius: Dp = 18.dp
    val ButtonHeight: Dp = 52.dp

    private fun style(size: Int, line: Int, weight: FontWeight = FontWeight.Normal, spacing: Float = 0f) = TextStyle(
        fontFamily = Onest,
        fontWeight = weight,
        fontSize = size.sp,
        lineHeight = line.sp,
        letterSpacing = spacing.sp,
    )

    val Display = style(32, 36, FontWeight.SemiBold, -0.6f)
    val Title = style(30, 34, FontWeight.SemiBold, -0.6f)
    val Heading = style(24, 29, FontWeight.SemiBold, -0.4f)
    val SheetTitle = style(26, 30, FontWeight.SemiBold, -0.4f)
    val Big = style(20, 25, FontWeight.SemiBold, -0.2f)
    val Section = style(17, 22, FontWeight.SemiBold)
    val Strong = style(16, 21, FontWeight.SemiBold)
    val Body = style(16, 23)
    val BodyMedium = style(16, 22, FontWeight.Medium)
    val Small = style(15, 21)
    val SmallStrong = style(15, 21, FontWeight.SemiBold)
    val Meta = style(14, 19)
    val MetaStrong = style(14, 19, FontWeight.SemiBold)
    val Caption = style(13, 17)
    val Tag = style(12, 16, FontWeight.SemiBold)
}

enum class PillStyle { Primary, Secondary }

/** Botón píldora: el mismo estilo que «Terminar». La acción principal va en rojo. */
@Composable
fun PillButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    style: PillStyle = PillStyle.Secondary,
    enabled: Boolean = true,
    loading: Boolean = false,
    height: Dp = Fpc.ButtonHeight,
    leading: ImageVector? = null,
) {
    val primary = style == PillStyle.Primary
    val bg = if (primary) Fpc.Red else Color.White
    val fg = if (primary) Color.White else Fpc.Ink
    val interaction = remember { MutableInteractionSource() }
    Row(
        modifier = modifier
            .height(height)
            .clip(CircleShape)
            .background(if (enabled) bg else bg.copy(alpha = if (primary) 0.45f else 1f), CircleShape)
            .border(1.dp, if (primary) Color.Transparent else Fpc.Line, CircleShape)
            .clickable(interaction, indication = androidx.compose.foundation.LocalIndication.current, enabled = enabled && !loading, role = Role.Button, onClick = onClick)
            .pressScale(interaction)
            .padding(horizontal = 22.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (loading) {
            CircularProgressIndicator(color = fg, strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
        } else {
            if (leading != null) {
                Icon(leading, null, tint = fg.copy(alpha = if (enabled) 1f else 0.5f), modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
            }
            Text(
                text,
                style = Fpc.SmallStrong,
                color = fg.copy(alpha = if (enabled || primary) 1f else 0.45f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/** Botón redondo gris con flecha atrás. */
@Composable
fun BackCircle(onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector = FpcIcons.Back, description: String = "Atrás") {
    Box(
        modifier = modifier
            .size(44.dp)
            .clip(CircleShape)
            .background(Fpc.Soft)
            .clickable(role = Role.Button, onClickLabel = description, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, description, tint = Fpc.Ink, modifier = Modifier.size(20.dp))
    }
}

/** Barra superior simple: atrás a la izquierda y lo que se necesite a la derecha. */
@Composable
fun FpcTopBar(
    modifier: Modifier = Modifier,
    onBack: (() -> Unit)? = null,
    end: @Composable RowScope.() -> Unit = {},
) {
    Row(
        modifier = modifier.fillMaxWidth().heightIn(min = 56.dp).padding(start = 16.dp, end = 16.dp, top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (onBack != null) BackCircle(onBack)
        Spacer(Modifier.weight(1f))
        end()
    }
}

/** Título grande de pantalla, con subtítulo opcional. */
@Composable
fun ScreenTitle(title: String, modifier: Modifier = Modifier, subtitle: String? = null, style: TextStyle = Fpc.Title) {
    Column(modifier.padding(horizontal = Fpc.Page)) {
        Text(title, style = style, color = Fpc.Ink, modifier = Modifier.semantics { heading() })
        if (subtitle != null) Text(subtitle, style = Fpc.Body, color = Fpc.Text2, modifier = Modifier.padding(top = 8.dp))
    }
}

/** Título de sección dentro de una lista. */
@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        style = Fpc.Section,
        color = Fpc.Ink,
        modifier = modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 22.dp, bottom = 12.dp).semantics { heading() },
    )
}

/** Opción elegible (píldora con radio o casilla). Elegida: borde oscuro y marca. */
@Composable
fun ChoiceRow(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    multiple: Boolean = false,
    shape: RoundedCornerShape = RoundedCornerShape(16.dp),
    trailing: String? = null,
    warn: Boolean = false,
    /** Sin borde propio: para filas dentro de una tarjeta o de una hoja. */
    bordered: Boolean = true,
) {
    val border by animateColorAsState(if (selected) (if (warn) Fpc.RedText else Fpc.Ink) else Fpc.Line, label = "choiceBorder")
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(if (selected && warn) Fpc.RedSoft else Color.White)
            .then(if (bordered) Modifier.border(if (selected) 2.dp else 1.dp, border, shape) else Modifier)
            .clickable(role = if (multiple) Role.Checkbox else Role.RadioButton, onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Mark(selected, multiple, warn)
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(text, style = Fpc.BodyMedium, color = if (selected && warn) Fpc.RedText else Fpc.Ink)
            if (detail != null) Text(detail, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
        }
        if (trailing != null) Text(trailing, style = Fpc.Meta, color = Fpc.Text2)
    }
}

@Composable
private fun Mark(selected: Boolean, multiple: Boolean, warn: Boolean = false) {
    val color = if (warn) Fpc.RedText else Fpc.Ink
    if (multiple) {
        Box(
            Modifier
                .size(22.dp)
                .clip(RoundedCornerShape(6.dp))
                .background(if (selected) color else Color.Transparent)
                .border(2.dp, if (selected) color else Fpc.Text3, RoundedCornerShape(6.dp)),
            contentAlignment = Alignment.Center,
        ) {
            if (selected) Icon(FpcIcons.Check, null, tint = Color.White, modifier = Modifier.size(14.dp))
        }
    } else {
        Box(
            Modifier.size(22.dp).border(2.dp, if (selected) color else Fpc.Text3, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            if (selected) Box(Modifier.size(10.dp).background(color, CircleShape))
        }
    }
}

/** Píldora compacta seleccionable (resultados, filtros). */
@Composable
fun SelectPill(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    warn: Boolean = false,
) {
    val fg = when {
        selected && warn -> Fpc.RedText
        else -> Fpc.Ink
    }
    Row(
        modifier = modifier
            .height(42.dp)
            .clip(CircleShape)
            .background(if (selected && warn) Fpc.RedSoft else Color.White)
            .border(if (selected) 2.dp else 1.dp, if (selected) fg else Fpc.Line, CircleShape)
            .clickable(role = Role.RadioButton, onClick = onClick)
            .padding(horizontal = 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (selected) {
            Icon(FpcIcons.Check, null, tint = fg, modifier = Modifier.size(14.dp))
            Spacer(Modifier.width(6.dp))
        }
        Text(text, style = Fpc.MetaStrong, color = fg, maxLines = 1)
    }
}

/** Tarjeta con borde fino. */
@Composable
fun FpcCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    border: Color = Fpc.Line,
    background: Color = Color.White,
    padding: PaddingValues = PaddingValues(18.dp),
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = RoundedCornerShape(Fpc.CardRadius)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(background)
            .border(BorderStroke(1.dp, border), shape)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .padding(padding),
        content = content,
    )
}

/** Etiqueta pequeña de estado. */
enum class TagTone { Neutral, Amber, Red, Green, Outline, Dark }

@Composable
fun FpcTag(text: String, modifier: Modifier = Modifier, tone: TagTone = TagTone.Neutral) {
    val (bg, fg) = when (tone) {
        TagTone.Neutral -> Fpc.Soft to Fpc.Text2
        TagTone.Amber -> Fpc.AmberSoft to Fpc.AmberText
        TagTone.Red -> Fpc.RedSoft to Fpc.RedText
        TagTone.Green -> Fpc.GreenSoft to Fpc.Green
        TagTone.Outline -> Color.White to Fpc.Text2
        TagTone.Dark -> Fpc.Ink to Color.White
    }
    Text(
        text,
        style = Fpc.Tag,
        color = fg,
        modifier = modifier
            .clip(CircleShape)
            .background(bg)
            .then(if (tone == TagTone.Outline) Modifier.border(1.dp, Fpc.Line, CircleShape) else Modifier)
            .padding(horizontal = 9.dp, vertical = 3.dp),
    )
}

/** Avatar con iniciales. */
@Composable
fun Initials(name: String, modifier: Modifier = Modifier, size: Dp = 44.dp, background: Color = Fpc.Soft) {
    val text = name.split(' ').filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }
    Box(modifier.size(size).clip(CircleShape).background(background), contentAlignment = Alignment.Center) {
        Text(text, style = Fpc.MetaStrong.copy(fontSize = (size.value * 0.34f).sp), color = Fpc.Ink)
    }
}

/** Ícono dentro de un recuadro suave. */
@Composable
fun IconBox(icon: ImageVector, modifier: Modifier = Modifier, size: Dp = 72.dp, tint: Color = Fpc.Ink, background: Color = Fpc.Soft) {
    Box(
        modifier.size(size).clip(RoundedCornerShape(size * 0.3f)).background(background),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, null, tint = tint, modifier = Modifier.size(size * 0.48f))
    }
}

/** Estado vacío arriba de la pantalla, con la acción justo debajo. */
@Composable
fun EmptyBlock(
    icon: ImageVector,
    title: String,
    body: String,
    modifier: Modifier = Modifier,
    hint: String? = null,
    actions: @Composable ColumnScope.() -> Unit = {},
) {
    Column(modifier.fillMaxWidth().padding(start = 32.dp, end = 32.dp, top = 40.dp, bottom = 24.dp)) {
        IconBox(icon)
        Spacer(Modifier.height(20.dp))
        Text(title, style = Fpc.Heading, color = Fpc.Ink)
        Spacer(Modifier.height(10.dp))
        Text(body, style = Fpc.Body, color = Fpc.Text2)
        Spacer(Modifier.height(24.dp))
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp), content = actions)
        if (hint != null) Text(hint, style = Fpc.Caption, color = Fpc.Text3, modifier = Modifier.padding(top = 12.dp))
    }
}

/** Aviso en un recuadro suave con ícono. */
@Composable
fun Callout(text: String, modifier: Modifier = Modifier, icon: ImageVector = FpcIcons.Info, background: Color = Fpc.Soft, color: Color = Fpc.Ink) {
    Row(
        modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(background).padding(horizontal = 16.dp, vertical = 14.dp),
    ) {
        Icon(icon, null, tint = if (color == Fpc.Ink) Fpc.Text2 else color, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(12.dp))
        Text(text, style = Fpc.Meta.copy(lineHeight = 20.sp), color = color)
    }
}

/** Mensaje de error bajo un campo. */
@Composable
fun FieldErrorText(text: String, modifier: Modifier = Modifier) {
    Row(modifier.padding(top = 10.dp), verticalAlignment = Alignment.Top) {
        Icon(FpcIcons.Error, null, tint = Fpc.Error, modifier = Modifier.size(18.dp).padding(top = 1.dp))
        Spacer(Modifier.width(8.dp))
        Text(text, style = Fpc.Meta.copy(lineHeight = 20.sp), color = Fpc.Error)
    }
}

/** Enlace subrayado. */
@Composable
fun UnderlineLink(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, color: Color = Fpc.Ink) {
    Text(
        text,
        style = Fpc.SmallStrong.copy(textDecoration = if (enabled) TextDecoration.Underline else null),
        color = if (enabled) color else Fpc.Text3,
        modifier = modifier
            .clip(RoundedCornerShape(6.dp))
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(vertical = 8.dp, horizontal = 2.dp),
    )
}

/** Hoja inferior (modal bottom sheet) con asa, título y contenido. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FpcSheet(
    onDismiss: () -> Unit,
    title: String? = null,
    subtitle: String? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = state,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        containerColor = Color.White,
        contentColor = Fpc.Ink,
        scrimColor = Color(0x750C0808),
        tonalElevation = 0.dp,
        dragHandle = {
            Box(Modifier.padding(top = 10.dp, bottom = 12.dp).size(width = 36.dp, height = 4.dp).background(Fpc.LineStrong, CircleShape))
        },
    ) {
        Column(Modifier.fillMaxWidth().padding(start = Fpc.Page, end = Fpc.Page, bottom = 18.dp).navigationBarsPadding()) {
            if (title != null) Text(title, style = Fpc.SheetTitle, color = Fpc.Ink, modifier = Modifier.semantics { heading() })
            if (subtitle != null) Text(subtitle, style = Fpc.Small, color = Fpc.Text2, modifier = Modifier.padding(top = 6.dp))
            if (title != null || subtitle != null) Spacer(Modifier.height(16.dp))
            content()
        }
    }
}

/** Fila de lista con ícono, título, detalle y acción o valor a la derecha. */
@Composable
fun ListRow(
    title: String,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    detail: String? = null,
    value: String? = null,
    action: String? = null,
    titleColor: Color = Fpc.Ink,
    onClick: (() -> Unit)? = null,
    trailing: @Composable (RowScope.() -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .padding(vertical = 15.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, null, tint = titleColor, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(14.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(title, style = Fpc.BodyMedium, color = titleColor)
            if (detail != null) Text(detail, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
        }
        if (value != null) Text(value, style = Fpc.Small, color = Fpc.Text2, textAlign = TextAlign.End, modifier = Modifier.padding(start = 12.dp))
        if (action != null) {
            Text(
                action,
                style = Fpc.SmallStrong.copy(textDecoration = TextDecoration.Underline),
                color = Fpc.Ink,
                modifier = Modifier.padding(start = 12.dp),
            )
        }
        trailing?.invoke(this)
    }
}

/** Línea divisoria fina. */
@Composable
fun Hairline(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().height(1.dp).background(Fpc.Line))
}
