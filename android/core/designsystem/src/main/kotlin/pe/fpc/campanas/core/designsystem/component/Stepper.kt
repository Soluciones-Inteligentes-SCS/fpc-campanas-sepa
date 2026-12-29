package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.role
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
import pe.fpc.campanas.core.designsystem.theme.Onest
import pe.fpc.campanas.core.designsystem.theme.Tone

enum class StageState { Done, Current, Upcoming }

@Immutable
data class StageItem(val label: String, val state: StageState)

/**
 * Etapas del registro: una barra por etapa, todas del mismo tamaño. Solo cambia el color:
 * verde terminada, oscura la actual (como `StepSection` del front), gris las que siguen.
 */
@Composable
fun StageProgress(stages: ImmutableList<StageItem>, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    val done = stages.count { it.state == StageState.Done }
    Column(
        modifier = modifier
            .fillMaxWidth()
            .semantics {
                progressBarRangeInfo = ProgressBarRangeInfo(done.toFloat(), 0f..stages.size.toFloat(), stages.size - 1)
            },
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(spacing.xxs)) {
            stages.forEach { stage ->
                val color = when (stage.state) {
                    StageState.Done -> c.successFill
                    StageState.Current -> c.inverseSurface
                    StageState.Upcoming -> c.outline
                }
                Box(
                    Modifier
                        .weight(1f)
                        .height(6.dp)
                        .background(color, CampanasTheme.shapes.pill),
                )
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(spacing.xxs), modifier = Modifier.padding(top = spacing.xxs)) {
            stages.forEach { stage ->
                Text(
                    text = stage.label,
                    style = CampanasTheme.typography.micro.copy(
                        fontWeight = if (stage.state == StageState.Current) FontWeight.SemiBold else FontWeight.Normal,
                    ),
                    color = if (stage.state == StageState.Current) c.text else c.textSecondary,
                    textAlign = TextAlign.Center,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

enum class OptionTone { Default, Success, Warning, Danger }

/** Opción grande de una pregunta (una por fila). Sirve para opción única y múltiple. */
@Composable
fun OptionButton(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tone: OptionTone = OptionTone.Default,
    multiple: Boolean = false,
) {
    val c = CampanasTheme.colors
    val tones = CampanasTheme.tones
    // Seleccionada: oscura como toda selección; con tono si la respuesta tiene significado
    // (resultado negativo, sospecha, positivo).
    val (border, background, content) = when {
        !selected -> Triple(c.outline, c.surface, c.text)
        tone == OptionTone.Success -> tones[Tone.Green].let { Triple(it.dot, it.soft, it.content) }
        tone == OptionTone.Warning -> tones[Tone.Amber].let { Triple(it.dot, it.soft, it.content) }
        tone == OptionTone.Danger -> tones[Tone.Red].let { Triple(it.dot, it.soft, it.content) }
        else -> Triple(c.inverseSurface, c.surfaceSunken, c.text)
    }
    val shape = CampanasTheme.shapes.item
    val haptics = LocalHapticFeedback.current
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 60.dp)
            .background(background, shape)
            .border(if (selected) CampanasTheme.sizes.borderThick else CampanasTheme.sizes.borderThin, border, shape)
            .clickable(role = if (multiple) Role.Checkbox else Role.RadioButton) {
                haptics.performHapticFeedback(
                    when {
                        !multiple -> HapticFeedbackType.SegmentTick
                        selected -> HapticFeedbackType.ToggleOff
                        else -> HapticFeedbackType.ToggleOn
                    },
                )
                onClick()
            }
            .semantics { this.selected = selected }
            .padding(horizontal = 18.dp, vertical = CampanasTheme.spacing.md),
    ) {
        Text(
            text = text,
            style = CampanasTheme.typography.bodyLarge.copy(fontSize = 16.sp, fontWeight = FontWeight.Medium),
            color = content,
            modifier = Modifier.weight(1f),
        )
        if (selected) Icon(CampanasIcons.Check, contentDescription = null, tint = content, modifier = Modifier.size(20.dp))
    }
}

/**
 * Número de largo fijo (DNI, celular): un dígito sobre una línea por posición. [groups]
 * separa visualmente bloques (p. ej. 3-3-3 para el celular).
 */
@Composable
fun DigitSlots(
    value: String,
    length: Int,
    modifier: Modifier = Modifier,
    error: Boolean = false,
    groups: List<Int> = emptyList(),
) {
    val c = CampanasTheme.colors
    val breaks = groups.runningReduce(Int::plus).toSet()
    Row(
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.Bottom,
        modifier = modifier
            .fillMaxWidth()
            .clearAndSetSemantics { contentDescription = value.ifEmpty { "vacío" } },
    ) {
        repeat(length) { i ->
            if (i in breaks) Spacer(Modifier.width(14.dp)) else if (i > 0) Spacer(Modifier.width(8.dp))
            val filled = i < value.length
            val current = i == value.length
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(28.dp)) {
                Text(
                    text = value.getOrNull(i)?.toString().orEmpty(),
                    style = CampanasTheme.typography.displayLarge.copy(fontSize = 30.sp, lineHeight = 38.sp),
                    color = if (error) c.danger else c.heading,
                    textAlign = TextAlign.Center,
                )
                Box(
                    Modifier
                        .padding(top = 4.dp)
                        .fillMaxWidth()
                        .height(if (current || error) 3.dp else 2.dp)
                        .background(
                            when {
                                error -> c.danger
                                current -> c.inverseSurface
                                filled -> c.outlineStrong
                                else -> c.outlineStrong
                            },
                            CampanasTheme.shapes.pill,
                        ),
                )
            }
        }
    }
}

/** Número de largo variable (edad, peso, talla) en grande, con su unidad. */
@Composable
fun BigNumber(value: String, unit: String?, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Row(
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.Bottom,
        modifier = modifier.fillMaxWidth(),
    ) {
        Text(
            text = value.ifEmpty { "0" },
            style = CampanasTheme.typography.displayLarge.copy(fontSize = 52.sp, lineHeight = 60.sp),
            color = if (value.isEmpty()) c.outlineStrong else c.heading,
        )
        if (unit != null) {
            Text(
                text = unit,
                style = CampanasTheme.typography.titleMedium,
                color = c.textTertiary,
                modifier = Modifier.padding(start = CampanasTheme.spacing.xs, bottom = 10.dp),
            )
        }
    }
}

/**
 * Teclado numérico propio, como el marcador de teléfono: teclas sin borde de 64 dp con
 * ondulación al tocar y vibración de tecla ([HapticFeedbackType.KeyboardTap], que respeta
 * el ajuste de vibración del sistema). Mantener Borrar borra todo ([HapticFeedbackType.LongPress]).
 * [decimal] agrega la coma.
 */
@Composable
fun NumericKeypad(
    onKey: (Char) -> Unit,
    onDelete: () -> Unit,
    onClear: () -> Unit,
    modifier: Modifier = Modifier,
    decimal: Boolean = false,
    deleteDescription: String = "Borrar",
    clearDescription: String = "Borrar todo",
) {
    val haptics = LocalHapticFeedback.current
    val rows = listOf("123", "456", "789", if (decimal) ",0<" else " 0<")
    Column(verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xxs), modifier = modifier.fillMaxWidth()) {
        rows.forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm)) {
                row.forEach { key ->
                    when (key) {
                        ' ' -> Spacer(Modifier.weight(1f))
                        '<' -> Key(
                            modifier = Modifier.weight(1f),
                            description = deleteDescription,
                            onClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.KeyboardTap)
                                onDelete()
                            },
                            onLongClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                onClear()
                            },
                            longClickLabel = clearDescription,
                        ) {
                            Icon(CampanasIcons.Backspace, contentDescription = null, modifier = Modifier.size(26.dp))
                        }
                        else -> Key(
                            modifier = Modifier.weight(1f),
                            description = key.toString(),
                            onClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.KeyboardTap)
                                onKey(key)
                            },
                        ) {
                            Text(
                                text = key.toString(),
                                style = CampanasTheme.typography.displayLarge.copy(
                                    fontFamily = Onest,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 28.sp,
                                ),
                            )
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun Key(
    modifier: Modifier,
    description: String,
    onClick: () -> Unit,
    onLongClick: (() -> Unit)? = null,
    longClickLabel: String? = null,
    content: @Composable () -> Unit,
) {
    val c = CampanasTheme.colors
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .height(64.dp)
            .clip(CampanasTheme.shapes.pill)
            // La vibración la pone el teclado (KeyboardTap), no el clic por defecto.
            .combinedClickable(
                role = Role.Button,
                onClickLabel = description,
                onLongClickLabel = longClickLabel,
                hapticFeedbackEnabled = false,
                onLongClick = onLongClick,
                onClick = onClick,
            )
            .semantics(mergeDescendants = true) { contentDescription = description },
    ) {
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.material3.LocalContentColor provides c.heading,
            content = content,
        )
    }
}

/** Marca de estado junto a un título: "Lista" en verde o "Faltan N" en rojo. */
@Composable
fun StatusBadge(text: String, ready: Boolean, modifier: Modifier = Modifier) {
    val tone = CampanasTheme.tones[if (ready) Tone.Green else Tone.Red]
    val (bg, fg) = tone.soft to tone.content
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.xxs),
        modifier = modifier
            .background(bg, CampanasTheme.shapes.pill)
            .padding(start = if (ready) 8.dp else 10.dp, end = 10.dp, top = 3.dp, bottom = 3.dp),
    ) {
        if (ready) Icon(CampanasIcons.Check, contentDescription = null, tint = fg, modifier = Modifier.size(14.dp))
        Text(text = text, style = CampanasTheme.typography.caption, color = fg)
    }
}

/** Ícono de lápiz en caja: indica que la fila se puede tocar para corregir. */
@Composable
fun EditMark(modifier: Modifier = Modifier, tint: Color = CampanasTheme.colors.textSecondary) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(34.dp)
            .background(CampanasTheme.colors.surface, CampanasTheme.shapes.button)
            .border(CampanasTheme.sizes.borderThin, CampanasTheme.colors.outline, CampanasTheme.shapes.button),
    ) {
        Icon(CampanasIcons.Pencil, contentDescription = null, tint = tint, modifier = Modifier.size(17.dp))
    }
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun StepperPreview() {
    CampanasTheme {
        Column(
            Modifier
                .background(CampanasTheme.colors.background)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            StageProgress(
                persistentListOf(
                    StageItem("Datos", StageState.Done),
                    StageItem("Firma", StageState.Current),
                    StageItem("Observación", StageState.Upcoming),
                    StageItem("Tamizaje", StageState.Upcoming),
                ),
            )
            OptionButton("Femenino", selected = true, onClick = {})
            OptionButton("Sospecha", selected = true, onClick = {}, tone = OptionTone.Warning)
            OptionButton("Masculino", selected = false, onClick = {})
            DigitSlots("4182", 8)
            DigitSlots("98765", 9, groups = listOf(3, 3, 3))
            BigNumber("46", "años")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatusBadge("Lista", ready = true)
                StatusBadge("Faltan 2", ready = false)
                EditMark()
            }
            NumericKeypad(onKey = {}, onDelete = {}, onClear = {})
        }
    }
}
