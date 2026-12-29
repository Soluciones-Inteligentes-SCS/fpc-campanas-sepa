package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone

/*
 * Perfil de campo del sistema de diseño (02-DOCS/ux-definicion-movil/07): controles grandes
 * para usar con una mano, de pie y al sol. Nada cambia de alto al cambiar de estado.
 */

/** Alto de la acción principal fija al pie. */
val FieldActionHeight = 56.dp

/**
 * Estado de envío, siempre visible en la cabecera (FM-70). Ocupa siempre el mismo ancho
 * mínimo para que el cambio de texto no mueva lo que tiene al lado.
 */
@Composable
fun SyncStatusPill(
    text: String,
    tone: Tone,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = CampanasTheme.tones[tone]
    Row(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .heightIn(min = 36.dp)
            .clip(CampanasTheme.shapes.pill)
            .background(colors.soft)
            .border(CampanasTheme.sizes.borderThin, colors.ring, CampanasTheme.shapes.pill)
            .clickable(role = Role.Button, onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 6.dp),
    ) {
        Box(
            Modifier
                .size(8.dp)
                .background(colors.dot, CircleShape),
        )
        Text(text = text, style = CampanasTheme.typography.label, color = colors.content, maxLines = 1)
    }
}

/**
 * Dónde se está registrando: campaña y actividad, con «Cambiar». [warning] avisa si la
 * actividad no es de hoy.
 */
@Composable
fun ContextChip(
    title: String,
    detail: String,
    actionLabel: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    warning: String? = null,
) {
    val c = CampanasTheme.colors
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .background(c.surface)
            .border(CampanasTheme.sizes.borderThin, c.outline, CampanasTheme.shapes.item)
            .clickable(role = Role.Button, onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(text = title, style = CampanasTheme.typography.value, color = c.text, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(
                    text = detail,
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Text(
                text = actionLabel,
                style = CampanasTheme.typography.label.copy(fontWeight = FontWeight.SemiBold),
                color = c.primary,
                modifier = Modifier.padding(start = 12.dp),
            )
        }
        if (warning != null) {
            Text(
                text = warning,
                style = CampanasTheme.typography.bodySmall,
                color = CampanasTheme.tones[Tone.Amber].content,
                modifier = Modifier.padding(top = 6.dp),
            )
        }
    }
}

/**
 * Opciones de igual ancho en una fila (sexo, tipo de documento, resultado). Todas tienen el
 * mismo alto y la elegida no cambia de tamaño.
 */
@Composable
fun <T> ChoiceButtons(
    options: ImmutableList<T>,
    selected: T?,
    onSelect: (T) -> Unit,
    label: @Composable (T) -> String,
    modifier: Modifier = Modifier,
    tone: (T) -> OptionTone = { OptionTone.Default },
    enabled: Boolean = true,
    height: androidx.compose.ui.unit.Dp = 52.dp,
) {
    val c = CampanasTheme.colors
    val tones = CampanasTheme.tones
    val haptics = LocalHapticFeedback.current
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = modifier.fillMaxWidth()) {
        options.forEach { option ->
            val isSelected = option == selected
            val (border, background, content) = when {
                !isSelected -> Triple(c.outline, c.surface, if (enabled) c.text else c.textTertiary)
                tone(option) == OptionTone.Success -> tones[Tone.Green].let { Triple(it.dot, it.soft, it.content) }
                tone(option) == OptionTone.Warning -> tones[Tone.Amber].let { Triple(it.dot, it.soft, it.content) }
                tone(option) == OptionTone.Danger -> tones[Tone.Red].let { Triple(it.dot, it.soft, it.content) }
                else -> Triple(c.inverseSurface, c.inverseSurface, c.onInverseSurface)
            }
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = height)
                    .clip(CampanasTheme.shapes.small)
                    .background(background)
                    // El borde tiene siempre el mismo grosor: elegir no mueve el texto.
                    .border(CampanasTheme.sizes.borderThick, border, CampanasTheme.shapes.small)
                    .clickable(enabled = enabled, role = Role.RadioButton) {
                        haptics.performHapticFeedback(HapticFeedbackType.SegmentTick)
                        onSelect(option)
                    }
                    .semantics { this.selected = isSelected }
                    .padding(horizontal = 6.dp, vertical = 8.dp),
            ) {
                Text(
                    text = label(option),
                    style = CampanasTheme.typography.label.copy(fontSize = 15.sp, fontWeight = FontWeight.SemiBold),
                    color = content,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                )
            }
        }
    }
}

/**
 * Prueba de la actividad: marca grande, nombre y tipo de cáncer (color **y** texto). Al
 * marcarla aparece [result] debajo, dentro de la misma fila: solo empuja lo que está abajo.
 */
@Composable
fun ExamRow(
    name: String,
    typeName: String,
    typeColor: Color,
    checked: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
    note: String? = null,
    result: (@Composable () -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    val reduced = CampanasTheme.reducedMotion
    val haptics = LocalHapticFeedback.current
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .background(c.surface)
            .border(
                if (checked) CampanasTheme.sizes.borderThick else CampanasTheme.sizes.borderThin,
                if (checked) c.inverseSurface else c.outline,
                CampanasTheme.shapes.item,
            ),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 64.dp)
                .clickable(role = Role.Checkbox) {
                    haptics.performHapticFeedback(if (checked) HapticFeedbackType.ToggleOff else HapticFeedbackType.ToggleOn)
                    onToggle()
                }
                .semantics { selected = checked }
                .padding(horizontal = 16.dp, vertical = 10.dp),
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(28.dp)
                    .background(if (checked) c.inverseSurface else c.surface, CampanasTheme.shapes.small)
                    .border(CampanasTheme.sizes.borderThick, if (checked) c.inverseSurface else c.outlineStrong, CampanasTheme.shapes.small),
            ) {
                if (checked) Icon(CampanasIcons.Check, contentDescription = null, tint = c.onInverseSurface, modifier = Modifier.size(18.dp))
            }
            Column(Modifier.weight(1f)) {
                Text(text = name, style = CampanasTheme.typography.bodyLarge.copy(fontSize = 17.sp, fontWeight = FontWeight.Medium), color = c.text)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Box(
                        Modifier
                            .size(8.dp)
                            .background(typeColor, CircleShape),
                    )
                    Text(text = typeName, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
                }
            }
        }
        AnimatedVisibility(
            visible = checked && result != null,
            enter = if (reduced) fadeIn(snap()) else expandVertically(tween(180)) + fadeIn(tween(180)),
            exit = if (reduced) fadeOut(snap()) else shrinkVertically(tween(150)) + fadeOut(tween(120)),
        ) {
            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 14.dp)) {
                result?.invoke()
                if (note != null) {
                    Text(
                        text = note,
                        style = CampanasTheme.typography.bodySmall,
                        color = CampanasTheme.tones[Tone.Amber].content,
                        modifier = Modifier.padding(top = 8.dp),
                    )
                }
            }
        }
    }
}

/**
 * «Le falta…»: en ámbar, no en rojo; faltar no es un error (FM-38). Cada dato es un atajo
 * para completarlo.
 */
@Composable
fun MissingBanner(
    title: String,
    items: ImmutableList<String>,
    onItem: (index: Int) -> Unit,
    modifier: Modifier = Modifier,
    body: String? = null,
) {
    val tone = CampanasTheme.tones[Tone.Amber]
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(tone.soft, CampanasTheme.shapes.tile)
            .border(CampanasTheme.sizes.borderThin, tone.ring, CampanasTheme.shapes.tile)
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(CampanasIcons.Alert, contentDescription = null, tint = tone.content, modifier = Modifier.size(18.dp))
            Text(text = title, style = CampanasTheme.typography.value, color = tone.content)
        }
        if (body != null) {
            Text(text = body, style = CampanasTheme.typography.bodySmall, color = tone.content, modifier = Modifier.padding(top = 4.dp))
        }
        if (items.isNotEmpty()) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier
                    .padding(top = 10.dp)
                    .fillMaxWidth(),
            ) {
                // Pocos datos: caben en dos líneas sin desplazar. Se agrupan en filas de 3.
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items.chunked(3).forEachIndexed { row, chunk ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            chunk.forEachIndexed { i, item ->
                                SmallButton(text = item, onClick = { onItem(row * 3 + i) })
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Fila de la lista de participantes. Las marcas van a la derecha, en un ancho fijo. */
@Composable
fun ParticipantRow(
    name: String,
    meta: String,
    detail: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tags: (@Composable () -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        modifier = modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .background(c.surface)
            .border(CampanasTheme.sizes.borderThin, c.outline, CampanasTheme.shapes.item)
            .clickable(role = Role.Button, onClick = onClick)
            .heightIn(min = 72.dp)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Column(Modifier.weight(1f)) {
            Text(text = name, style = CampanasTheme.typography.value, color = c.text, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(text = meta, style = CampanasTheme.typography.bodySmall, color = c.textSecondary, maxLines = 1)
            if (detail != null) {
                Text(text = detail, style = CampanasTheme.typography.bodySmall, color = c.textTertiary, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        if (tags != null) {
            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) { tags() }
        }
        Icon(CampanasIcons.ChevronRight, contentDescription = null, tint = c.textTertiary, modifier = Modifier.size(18.dp))
    }
}

/**
 * Sección de la ficha: título, resumen y **Editar**. Bloqueada, muestra el candado y la
 * razón en lugar de la acción. [highlight] marca la que se acaba de guardar.
 */
@Composable
fun SectionSummary(
    title: String,
    lines: ImmutableList<String>,
    modifier: Modifier = Modifier,
    editLabel: String? = null,
    onEdit: (() -> Unit)? = null,
    lockedReason: String? = null,
    pending: String? = null,
    highlight: Boolean = false,
    extra: (@Composable () -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .background(if (highlight) CampanasTheme.tones[Tone.Green].soft else c.surface)
            .border(CampanasTheme.sizes.borderThin, c.outline, CampanasTheme.shapes.item)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = title,
                style = CampanasTheme.typography.label.copy(fontWeight = FontWeight.SemiBold),
                color = c.textSecondary,
                modifier = Modifier
                    .weight(1f)
                    .semantics { heading() },
            )
            when {
                lockedReason != null -> Icon(CampanasIcons.Lock, contentDescription = null, tint = c.textTertiary, modifier = Modifier.size(18.dp))
                onEdit != null && editLabel != null -> Text(
                    text = editLabel,
                    style = CampanasTheme.typography.label.copy(fontWeight = FontWeight.SemiBold),
                    color = c.primary,
                    modifier = Modifier
                        .clip(CampanasTheme.shapes.small)
                        .clickable(role = Role.Button, onClick = onEdit)
                        .heightIn(min = 40.dp)
                        .padding(horizontal = 8.dp, vertical = 10.dp),
                )
            }
        }
        lines.forEach { line ->
            Text(text = line, style = CampanasTheme.typography.bodyMedium, color = c.text, modifier = Modifier.padding(top = 2.dp))
        }
        extra?.invoke()
        if (pending != null) {
            Text(text = pending, style = CampanasTheme.typography.bodySmall, color = CampanasTheme.tones[Tone.Amber].content, modifier = Modifier.padding(top = 6.dp))
        }
        if (lockedReason != null) {
            Text(text = lockedReason, style = CampanasTheme.typography.bodySmall, color = c.textSecondary, modifier = Modifier.padding(top = 6.dp))
        }
    }
}

/**
 * Conflicto de una sección (FM-75): lo de este teléfono y lo del servidor como dos tarjetas
 * del mismo tamaño. Tocar una la elige.
 */
@Composable
fun ConflictChoice(
    title: String,
    mineLabel: String,
    mine: String,
    theirsLabel: String,
    theirs: String,
    onMine: () -> Unit,
    onTheirs: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val tone = CampanasTheme.tones[Tone.Amber]
    Column(
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = modifier
            .fillMaxWidth()
            .background(tone.soft, CampanasTheme.shapes.tile)
            .border(CampanasTheme.sizes.borderThin, tone.ring, CampanasTheme.shapes.tile)
            .padding(14.dp),
    ) {
        Text(text = title, style = CampanasTheme.typography.value, color = tone.content)
        ConflictOption(label = mineLabel, value = mine, onClick = onMine)
        ConflictOption(label = theirsLabel, value = theirs, onClick = onTheirs)
    }
}

@Composable
private fun ConflictOption(label: String, value: String, onClick: () -> Unit) {
    val c = CampanasTheme.colors
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .background(c.surface)
            .border(CampanasTheme.sizes.borderThin, c.outline, CampanasTheme.shapes.item)
            .clickable(role = Role.Button, onClick = onClick)
            .heightIn(min = 64.dp)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Text(text = label, style = CampanasTheme.typography.label, color = c.textSecondary)
        Text(text = value, style = CampanasTheme.typography.bodyLarge, color = c.text, modifier = Modifier.padding(top = 2.dp))
    }
}

/** Pastilla de filtro (Participantes, Seguimiento). La elegida es oscura; no cambia de tamaño. */
@Composable
fun FilterPill(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    count: Int? = null,
) {
    val c = CampanasTheme.colors
    Row(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .heightIn(min = 40.dp)
            .clip(CampanasTheme.shapes.pill)
            .background(if (selected) c.inverseSurface else c.surface)
            .border(CampanasTheme.sizes.borderThin, if (selected) c.inverseSurface else c.outline, CampanasTheme.shapes.pill)
            .clickable(role = Role.Tab, onClick = onClick)
            .semantics { this.selected = selected }
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Text(
            text = text,
            style = CampanasTheme.typography.label.copy(fontWeight = FontWeight.Medium),
            color = if (selected) c.onInverseSurface else c.text,
            maxLines = 1,
        )
        if (count != null) {
            Text(
                text = count.toString(),
                style = CampanasTheme.typography.label.copy(fontWeight = FontWeight.SemiBold),
                color = if (selected) c.onInverseSurface else c.textSecondary,
            )
        }
    }
}

/** Etapas de un hallazgo en SEPA: la actual en negrita, las pasadas con check. */
@Composable
fun StageTrack(
    stages: ImmutableList<String>,
    current: Int,
    modifier: Modifier = Modifier,
    closed: Boolean = false,
) {
    val c = CampanasTheme.colors
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), modifier = modifier.fillMaxWidth()) {
        stages.forEachIndexed { index, _ ->
            val color = when {
                closed && index == current -> CampanasTheme.tones[Tone.Gray].dot
                index <= current -> c.inverseSurface
                else -> c.outline
            }
            Box(
                Modifier
                    .weight(1f)
                    .height(4.dp)
                    .background(color, CampanasTheme.shapes.pill),
            )
        }
    }
}

@Preview(showBackground = true, widthDp = 360, heightDp = 1100)
@Composable
internal fun FieldPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier
                .background(CampanasTheme.colors.background)
                .padding(16.dp),
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SyncStatusPill("Todo enviado", Tone.Green, onClick = {})
                SyncStatusPill("12 por enviar", Tone.Amber, onClick = {})
            }
            ContextChip(
                title = "Prevención Integral 2026",
                detail = "Día 2 · Huancané · C.S. Huancané",
                actionLabel = "Cambiar",
                onClick = {},
            )
            ChoiceButtons(
                options = persistentListOf("DNI", "CE", "CPP"),
                selected = "DNI",
                onSelect = {},
                label = { it },
            )
            ExamRow(
                name = "IVAA",
                typeName = "Cuello uterino",
                typeColor = Color(0xFFC9552E),
                checked = true,
                onToggle = {},
                note = "Es un hallazgo. La sede revisará el caso para derivarlo a SEPA.",
                result = {
                    ChoiceButtons(
                        options = persistentListOf("Pendiente", "Negativo", "Sospechoso", "Positivo"),
                        selected = "Sospechoso",
                        onSelect = {},
                        label = { it },
                        tone = { if (it == "Sospechoso") OptionTone.Warning else OptionTone.Default },
                        height = 44.dp,
                    )
                },
            )
            MissingBanner(title = "Le falta", items = persistentListOf("Celular", "Firma"), onItem = {})
            ParticipantRow(
                name = "María Quispe Huamán",
                meta = "DNI 45871236 · 34 años",
                detail = "Día 2 · Huancané · por Ana R.",
                onClick = {},
                tags = { Chip("Hallazgo", tone = Tone.Red) },
            )
            SectionSummary(
                title = "Contacto",
                lines = persistentListOf("987 654 321"),
                editLabel = "Editar",
                onEdit = {},
            )
            ConflictChoice(
                title = "Luis M. cambió el celular. ¿Cuál queda?",
                mineLabel = "El tuyo",
                mine = "987 654 321",
                theirsLabel = "El de Luis M.",
                theirs = "987 111 222",
                onMine = {},
                onTheirs = {},
            )
        }
    }
}
