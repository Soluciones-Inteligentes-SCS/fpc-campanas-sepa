package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone

// Componentes de presentación del sistema de diseño de fpc-front (badge.tsx, icon.tsx,
// date-tile.tsx, inline-alert.tsx, empty-state.tsx, check-list.tsx).

/** Etiqueta de estado con fondo suave. Para estados que deben verse de un vistazo. */
@Composable
fun Chip(text: String, modifier: Modifier = Modifier, tone: Tone = Tone.Gray) {
    val colors = CampanasTheme.tones[tone]
    Text(
        text = text,
        style = CampanasTheme.typography.caption,
        color = colors.content,
        maxLines = 1,
        modifier = modifier
            .background(colors.soft, CampanasTheme.shapes.pill)
            .padding(horizontal = 10.dp, vertical = 3.dp),
    )
}

/** Estado discreto: punto de color y texto. Para listas densas. */
@Composable
fun Status(text: String, tone: Tone, modifier: Modifier = Modifier) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier,
    ) {
        Box(
            Modifier
                .size(CampanasTheme.sizes.dot)
                .background(CampanasTheme.tones[tone].dot, CircleShape),
        )
        Text(text = text, style = CampanasTheme.typography.bodySmall, color = CampanasTheme.colors.text, maxLines = 1)
    }
}

/** Etiqueta con borde para metadatos de identidad (DNI, campaña, distrito). */
@Composable
fun MetaTag(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null) {
    val c = CampanasTheme.colors
    val shape = androidx.compose.foundation.shape.RoundedCornerShape(CampanasTheme.radii.xs)
    Row(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xxs),
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .border(CampanasTheme.sizes.borderThin, c.outline, shape)
            .padding(horizontal = 6.dp, vertical = 2.dp),
    ) {
        if (icon != null) {
            Icon(icon, contentDescription = null, tint = c.textTertiary, modifier = Modifier.size(12.dp))
        }
        Text(text = text, style = CampanasTheme.typography.caption, color = c.textSecondary, maxLines = 1)
    }
}

/** Ícono enmarcado con el color de un tono: marca una sección o un paso. */
@Composable
fun ToneIcon(icon: ImageVector, tone: Tone, modifier: Modifier = Modifier) {
    val colors = CampanasTheme.tones[tone]
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(CampanasTheme.sizes.iconTile)
            .background(colors.soft, CampanasTheme.shapes.tile)
            .border(CampanasTheme.sizes.borderThin, colors.ring, CampanasTheme.shapes.tile),
    ) {
        Icon(icon, contentDescription = null, tint = colors.content, modifier = Modifier.size(CampanasTheme.sizes.iconSmall))
    }
}

/** Ícono enmarcado neutro: filas clave y cifras. */
@Composable
fun IconTile(icon: ImageVector, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(CampanasTheme.sizes.iconTile)
            .background(c.surfaceSunken, CampanasTheme.shapes.tile)
            .border(CampanasTheme.sizes.borderThin, c.outline, CampanasTheme.shapes.tile),
    ) {
        Icon(icon, contentDescription = null, tint = c.textSecondary, modifier = Modifier.size(CampanasTheme.sizes.iconSmall))
    }
}

/** Fecha en bloque (día y mes abreviado). [urgent] la pinta en rojo, p. ej. si es hoy. */
@Composable
fun DateTile(day: Int, month: String, modifier: Modifier = Modifier, urgent: Boolean = false) {
    val c = CampanasTheme.colors
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
        modifier = modifier
            .size(44.dp)
            .background(c.surface, CampanasTheme.shapes.tile)
            .border(
                CampanasTheme.sizes.borderThin,
                if (urgent) c.primaryContainerStrong else c.outline,
                CampanasTheme.shapes.tile,
            )
            .semantics(mergeDescendants = true) {},
    ) {
        Text(
            text = day.toString(),
            style = CampanasTheme.typography.titleSmall.copy(fontFeatureSettings = "tnum"),
            color = if (urgent) c.primary else c.text,
        )
        Text(text = month, style = CampanasTheme.typography.micro, color = c.textSecondary)
    }
}

/**
 * Aviso en línea. [Tone.Red] para alertas y errores; [Tone.Amber] para algo que revisar
 * (también el bloqueo de registro); [Tone.Green] para confirmaciones; [Tone.Gray] para
 * información.
 */
@Composable
fun InlineAlert(
    text: String,
    modifier: Modifier = Modifier,
    tone: Tone = Tone.Amber,
    icon: ImageVector? = if (tone == Tone.Red || tone == Tone.Amber) CampanasIcons.Alert else null,
    aside: String? = null,
) {
    val colors = CampanasTheme.tones[tone]
    Row(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        verticalAlignment = Alignment.Top,
        modifier = modifier
            .fillMaxWidth()
            .background(colors.soft, CampanasTheme.shapes.tile)
            // El gris se confunde con el fondo de pantalla: lleva un borde fino.
            .then(if (tone == Tone.Gray) Modifier.border(CampanasTheme.sizes.borderThin, colors.ring, CampanasTheme.shapes.tile) else Modifier)
            .padding(horizontal = CampanasTheme.spacing.lg, vertical = CampanasTheme.spacing.md),
    ) {
        if (icon != null) {
            Icon(
                icon,
                contentDescription = null,
                tint = colors.content,
                modifier = Modifier
                    .padding(top = 1.dp)
                    .size(16.dp),
            )
        }
        Text(text = text, style = CampanasTheme.typography.bodySmall, color = colors.content, modifier = Modifier.weight(1f))
        if (aside != null) {
            Text(text = aside, style = CampanasTheme.typography.bodySmall, color = colors.content.copy(alpha = 0.7f))
        }
    }
}

/** Estado vacío: qué falta y la acción para empezar. Nunca solo "No hay datos". */
@Composable
fun EmptyState(
    title: String,
    body: String,
    modifier: Modifier = Modifier,
    action: String? = null,
    onAction: (() -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier
            .fillMaxWidth()
            .background(c.surfaceSunken, CampanasTheme.shapes.item)
            .border(CampanasTheme.sizes.borderThin, c.outlineSoft, CampanasTheme.shapes.item)
            .padding(horizontal = 24.dp, vertical = 32.dp),
    ) {
        Text(text = title, style = CampanasTheme.typography.value.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold), color = c.text, textAlign = TextAlign.Center)
        Text(
            text = body,
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .widthIn(max = 320.dp)
                .padding(top = CampanasTheme.spacing.xxs),
        )
        if (action != null && onAction != null) {
            DarkButton(
                text = action,
                onClick = onAction,
                leadingIcon = CampanasIcons.Plus,
                modifier = Modifier.padding(top = CampanasTheme.spacing.xxl),
            )
        }
    }
}

/** Lista de lo que se va a guardar o se guardó, con un check verde por elemento. */
@Composable
fun CheckList(items: ImmutableList<String>, modifier: Modifier = Modifier, empty: String? = null) {
    val c = CampanasTheme.colors
    if (items.isEmpty()) {
        if (empty != null) Text(text = empty, style = CampanasTheme.typography.bodyMedium, color = c.textSecondary, modifier = modifier)
        return
    }
    Column(verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm), modifier = modifier) {
        items.forEach { item ->
            Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm)) {
                Icon(
                    CampanasIcons.Check,
                    contentDescription = null,
                    tint = CampanasTheme.tones[Tone.Green].dot,
                    modifier = Modifier
                        .padding(top = 2.dp)
                        .size(16.dp),
                )
                Text(text = item, style = CampanasTheme.typography.bodyMedium, color = c.text)
            }
        }
    }
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun DisplayPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier
                .background(CampanasTheme.colors.background)
                .padding(16.dp),
        ) {
            androidx.compose.foundation.layout.FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Tone.entries.forEach { Chip(it.name, tone = it) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Status("Sincronizado", Tone.Green)
                Status("Pendiente", Tone.Amber)
                Status("Rechazado", Tone.Red)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                MetaTag("DNI 45871236")
                MetaTag("CAM-026")
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                ToneIcon(CampanasIcons.Campaigns, Tone.Teal)
                ToneIcon(CampanasIcons.Records, Tone.Indigo)
                ToneIcon(CampanasIcons.Call, Tone.Rose)
                IconTile(CampanasIcons.Mail)
                DateTile(day = 7, month = "dic", urgent = true)
                DateTile(day = 12, month = "dic")
            }
            InlineAlert("El registro permanece bloqueado hasta que la jornada esté abierta.")
            InlineAlert("No se pudo subir el registro. Se reintentará con conexión.", tone = Tone.Red, aside = "2 min")
            InlineAlert("La transcripción llegará cuando haya conexión.", tone = Tone.Gray)
            EmptyState(
                title = "Aún no hay registros",
                body = "Abra la jornada y elija una campaña para registrar al primer beneficiario.",
                action = "Nuevo registro",
                onAction = {},
            )
            CheckList(persistentListOf("Datos del paciente", "Autorización firmada"))
        }
    }
}
