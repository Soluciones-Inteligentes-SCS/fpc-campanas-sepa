package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone

/**
 * Tarjeta base (`Card` del front): blanca, borde fino, radio 20, sin sombra. Si [onClick]
 * no es nulo, toda la tarjeta es pulsable.
 */
@Composable
fun CampanasCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    enabled: Boolean = true,
    color: Color = CampanasTheme.colors.surface,
    borderColor: Color = CampanasTheme.colors.outline,
    contentPadding: PaddingValues = PaddingValues(CampanasTheme.spacing.card),
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = CampanasTheme.shapes.card
    val border = BorderStroke(CampanasTheme.sizes.borderThin, borderColor)
    val inner: @Composable () -> Unit = {
        Column(modifier = Modifier.padding(contentPadding), content = content)
    }
    if (onClick != null) {
        Surface(
            onClick = onClick,
            enabled = enabled,
            shape = shape,
            color = color,
            border = border,
            modifier = modifier,
            content = inner,
        )
    } else {
        Surface(shape = shape, color = color, border = border, modifier = modifier, content = inner)
    }
}

/**
 * Tarjeta de sección con encabezado: título 15, descripción 13 y una acción opcional.
 * [icon] con [tone] marca la sección en formularios largos (nunca Red ni Amber).
 */
@Composable
fun SectionCard(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    icon: ImageVector? = null,
    tone: Tone = Tone.Gray,
    action: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val c = CampanasTheme.colors
    CampanasCard(modifier = modifier.fillMaxWidth()) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg),
            verticalAlignment = if (description != null) Alignment.Top else Alignment.CenterVertically,
            modifier = Modifier.padding(bottom = CampanasTheme.spacing.xxl),
        ) {
            if (icon != null) ToneIcon(icon = icon, tone = tone)
            Column(Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = CampanasTheme.typography.titleSmall,
                    color = c.heading,
                    modifier = Modifier.semantics { heading() },
                )
                if (description != null) {
                    Text(
                        text = description,
                        style = CampanasTheme.typography.bodySmall,
                        color = c.textSecondary,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
            }
            action?.invoke()
        }
        content()
    }
}

/**
 * Tarjeta interna gris (`Item` del front): un registro que se gestiona o se abre.
 * [actions] va a la derecha; con [onClick] y sin acciones muestra un chevrón. [highlight]
 * marca lo urgente (p. ej. lo de hoy) sin reordenar la lista.
 */
@Composable
fun Item(
    title: String,
    modifier: Modifier = Modifier,
    leading: (@Composable () -> Unit)? = null,
    tags: (@Composable RowScope.() -> Unit)? = null,
    meta: String? = null,
    body: String? = null,
    actions: (@Composable RowScope.() -> Unit)? = null,
    onClick: (() -> Unit)? = null,
    highlight: Boolean = false,
) {
    val c = CampanasTheme.colors
    val shape = CampanasTheme.shapes.item
    val container = if (highlight) c.primaryContainer else c.surfaceSunken
    val ring = if (highlight) c.primaryContainerStrong else c.outline
    val inner: @Composable () -> Unit = {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg),
            verticalAlignment = Alignment.Top,
            modifier = Modifier.padding(CampanasTheme.spacing.lg),
        ) {
            leading?.invoke()
            Column(Modifier.weight(1f)) {
                androidx.compose.foundation.layout.FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
                    verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xxs),
                    itemVerticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(text = title, style = CampanasTheme.typography.value, color = c.text)
                    if (tags != null) Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xs), content = tags)
                }
                if (meta != null) {
                    Text(
                        text = meta,
                        style = CampanasTheme.typography.bodySmall,
                        color = c.textSecondary,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
                if (body != null) {
                    Text(
                        text = body,
                        style = CampanasTheme.typography.bodySmall,
                        color = c.text,
                        modifier = Modifier.padding(top = CampanasTheme.spacing.xs),
                    )
                }
            }
            if (actions != null) {
                Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm), content = actions)
            } else if (onClick != null) {
                Icon(
                    CampanasIcons.ChevronRight,
                    contentDescription = null,
                    tint = c.textTertiary,
                    modifier = Modifier
                        .padding(top = 2.dp)
                        .size(CampanasTheme.sizes.iconSmall),
                )
            }
        }
    }
    val border = BorderStroke(CampanasTheme.sizes.borderThin, ring)
    if (onClick != null) {
        Surface(onClick = onClick, shape = shape, color = container, border = border, modifier = modifier.fillMaxWidth(), content = inner)
    } else {
        Surface(shape = shape, color = container, border = border, modifier = modifier.fillMaxWidth(), content = inner)
    }
}

/** Cifra con contexto (`StatTile` del front): ícono opcional, etiqueta, número y pista. */
@Composable
fun StatTile(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    hint: String? = null,
    icon: ImageVector? = null,
) {
    val c = CampanasTheme.colors
    CampanasCard(modifier = modifier.semantics(mergeDescendants = true) {}) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (icon != null) IconTile(icon = icon)
            Column {
                Text(text = label, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
                Text(text = value, style = CampanasTheme.typography.metric, color = c.heading)
                if (hint != null) {
                    Text(text = hint, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
                }
            }
        }
    }
}

@Immutable
data class DataRow(val label: String, val value: String)

/**
 * Datos de consulta como texto (`DataList` del front): etiqueta a la izquierda, valor a la
 * derecha, separados por líneas finas. Sin íconos ni tarjetas internas.
 */
@Composable
fun DataList(rows: ImmutableList<DataRow>, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Column(modifier = modifier.fillMaxWidth()) {
        rows.forEachIndexed { index, row ->
            Row(
                horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg),
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics(mergeDescendants = true) {}
                    .padding(vertical = CampanasTheme.spacing.md),
            ) {
                Text(text = row.label, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
                Text(
                    text = row.value,
                    style = CampanasTheme.typography.bodySmall.copy(fontWeight = FontWeight.Medium),
                    color = c.text,
                    textAlign = TextAlign.End,
                    modifier = Modifier.weight(1f),
                )
            }
            if (index < rows.lastIndex) HorizontalLine()
        }
    }
}

/** [DataList] dentro de una tarjeta blanca (resumen de confirmación, detalle de registro). */
@Composable
fun DataListCard(rows: ImmutableList<DataRow>, modifier: Modifier = Modifier) {
    CampanasCard(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(horizontal = CampanasTheme.spacing.card, vertical = CampanasTheme.spacing.xxs),
    ) {
        DataList(rows = rows)
    }
}

/**
 * CTA para sincronizar campañas. Con borde punteado mientras falta sincronizar (la acción
 * es la principal del momento, en rojo); verde y sólida al terminar.
 */
@Composable
fun SyncCard(
    title: String,
    description: String,
    actionLabel: String,
    done: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    val green = CampanasTheme.tones[Tone.Green]
    val radius = CampanasTheme.radii.card
    val shape = CampanasTheme.shapes.card
    Surface(
        onClick = onClick,
        enabled = enabled,
        shape = shape,
        color = if (done) green.soft else c.surface,
        border = if (done) BorderStroke(CampanasTheme.sizes.borderThin, green.ring) else null,
        modifier = modifier
            .fillMaxWidth()
            .then(if (done) Modifier else Modifier.dashedBorder(c.outlineStrong, CampanasTheme.sizes.borderThin, radius)),
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(CampanasTheme.spacing.card),
        ) {
            Column(Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = CampanasTheme.typography.titleSmall,
                    color = if (done) green.content else c.heading,
                )
                Text(
                    text = description,
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                    modifier = Modifier.padding(top = 2.dp),
                )
            }
            if (done) {
                Text(text = actionLabel, style = CampanasTheme.typography.button, color = green.content)
            } else {
                Text(
                    text = actionLabel,
                    style = CampanasTheme.typography.button,
                    color = c.onPrimary,
                    modifier = Modifier
                        .clip(CampanasTheme.shapes.button)
                        .background(if (enabled) c.primary else c.outline, CampanasTheme.shapes.button)
                        .padding(horizontal = CampanasTheme.spacing.lg, vertical = CampanasTheme.spacing.sm),
                )
            }
        }
    }
}

enum class ConsentStatus { Pending, Signed, Refused }

/**
 * Estado de la autorización de contacto dentro del formulario: Amber pendiente, Green
 * firmada, Gray no autoriza. [signature] muestra la miniatura; [actions] los botones.
 */
@Composable
fun ConsentRow(
    title: String,
    description: String,
    status: ConsentStatus,
    modifier: Modifier = Modifier,
    signature: (@Composable () -> Unit)? = null,
    actions: (@Composable () -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    val tone = CampanasTheme.tones[
        when (status) {
            ConsentStatus.Pending -> Tone.Amber
            ConsentStatus.Signed -> Tone.Green
            ConsentStatus.Refused -> Tone.Gray
        },
    ]
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(tone.soft, CampanasTheme.shapes.item)
            .border(CampanasTheme.sizes.borderThin, tone.ring, CampanasTheme.shapes.item)
            .padding(CampanasTheme.spacing.lg),
    ) {
        Text(text = title, style = CampanasTheme.typography.label, color = tone.content)
        Text(
            text = description,
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
            modifier = Modifier.padding(top = 2.dp, bottom = if (signature != null || actions != null) 10.dp else 0.dp),
        )
        if (signature != null) {
            Box(Modifier.padding(bottom = if (actions != null) 10.dp else 0.dp)) { signature() }
        }
        actions?.invoke()
    }
}

@Preview(showBackground = true, widthDp = 360, heightDp = 1400)
@Composable
internal fun CardsPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier
                .background(CampanasTheme.colors.background)
                .padding(16.dp),
        ) {
            SyncCard(
                title = "Sincronizar campañas",
                description = "Obligatorio al abrir la jornada. Descarga fichas y catálogos.",
                actionLabel = "Sincronizar",
                done = false,
                onClick = {},
            )
            SyncCard(
                title = "Campañas sincronizadas",
                description = "Hoy 08:12 · 3 campañas",
                actionLabel = "Listo",
                done = true,
                onClick = {},
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatTile("Campañas asignadas", "3", hint = "De esta jornada", modifier = Modifier.weight(1f))
                StatTile("Registrados", "27", hint = "En este equipo", modifier = Modifier.weight(1f))
            }
            SectionCard(title = "Registros de hoy", description = "Se suben solos al tener conexión.", icon = CampanasIcons.Records, tone = Tone.Indigo) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Item(
                        title = "María Quispe Huamán",
                        meta = "DNI 45871236 · 09:42",
                        tags = { Chip("Pendiente", tone = Tone.Amber) },
                        onClick = {},
                    )
                    Item(
                        title = "Rosa Medina",
                        meta = "Señal de alarma · llamar hoy",
                        tags = { Chip("Urgente", tone = Tone.Red) },
                        highlight = true,
                        onClick = {},
                    )
                }
            }
            DataListCard(
                rows = persistentListOf(
                    DataRow("Beneficiaria", "María Quispe Huamán"),
                    DataRow("DNI", "45871236"),
                    DataRow("Autorización", "Firmada"),
                ),
            )
            ConsentRow(
                title = "Autorización de contacto pendiente",
                description = "La paciente debe leer y firmar con el dedo.",
                status = ConsentStatus.Pending,
                actions = { SmallButton("Firmar autorización", onClick = {}) },
            )
            ConsentRow(
                title = "No autoriza el contacto",
                description = "No se le llamará desde el Call Center.",
                status = ConsentStatus.Refused,
            )
        }
    }
}
