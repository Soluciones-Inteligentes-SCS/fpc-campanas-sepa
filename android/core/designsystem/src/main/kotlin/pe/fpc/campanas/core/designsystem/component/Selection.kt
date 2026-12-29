package pe.fpc.campanas.core.designsystem.component

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.ImmutableSet
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.persistentSetOf
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/**
 * Opciones cortas excluyentes (`ChoiceGroup` del front). El seleccionado va oscuro.
 * [selected] = `null` si no hay respuesta.
 */
@Composable
fun <T> SingleChoiceChips(
    options: ImmutableList<T>,
    selected: T?,
    onSelect: (T) -> Unit,
    optionLabel: (T) -> String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        modifier = modifier.selectableGroup(),
    ) {
        options.forEach { option ->
            val isSelected = option == selected
            ChoiceChip(
                text = optionLabel(option),
                selected = isSelected,
                enabled = enabled,
                modifier = Modifier.selectable(
                    selected = isSelected,
                    enabled = enabled,
                    role = Role.RadioButton,
                    onClick = { onSelect(option) },
                ),
            )
        }
    }
}

/** Opciones de selección múltiple, con el mismo estilo que [SingleChoiceChips]. */
@Composable
fun <T> MultiChoiceChips(
    options: ImmutableList<T>,
    selected: ImmutableSet<T>,
    onToggle: (T) -> Unit,
    optionLabel: (T) -> String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        modifier = modifier,
    ) {
        options.forEach { option ->
            val isSelected = option in selected
            ChoiceChip(
                text = optionLabel(option),
                selected = isSelected,
                enabled = enabled,
                modifier = Modifier.toggleable(
                    value = isSelected,
                    enabled = enabled,
                    role = Role.Checkbox,
                    onValueChange = { onToggle(option) },
                ),
            )
        }
    }
}

@Composable
private fun ChoiceChip(text: String, selected: Boolean, enabled: Boolean, modifier: Modifier) {
    val c = CampanasTheme.colors
    val shape = CampanasTheme.shapes.small
    val container = if (selected) c.inverseSurface else c.surface
    val content = when {
        selected -> c.onInverseSurface
        enabled -> c.text
        else -> c.textTertiary
    }
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .heightIn(min = 44.dp)
            .clip(shape)
            .then(modifier)
            .background(container, shape)
            .then(if (selected) Modifier else Modifier.border(CampanasTheme.sizes.borderThin, c.outline, shape))
            .padding(horizontal = CampanasTheme.spacing.xl, vertical = CampanasTheme.spacing.sm),
    ) {
        Text(text = text, style = CampanasTheme.typography.button, color = content)
    }
}

/**
 * Sí / No de un toque (`ChoiceGroup` del front). En las señales de alarma, "Sí" se pinta
 * con el rojo de la marca (hay algo urgente); "No" va oscuro como cualquier selección.
 * `null` = sin responder.
 */
@Composable
fun YesNoSegmented(
    value: Boolean?,
    onValueChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    Row(
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        modifier = modifier.selectableGroup(),
    ) {
        Segment(
            text = stringResource(R.string.ds_yes),
            selected = value == true,
            selectedColor = c.primary,
            enabled = enabled,
            onClick = { onValueChange(true) },
        )
        Segment(
            text = stringResource(R.string.ds_no),
            selected = value == false,
            selectedColor = c.inverseSurface,
            enabled = enabled,
            onClick = { onValueChange(false) },
        )
    }
}

@Composable
private fun Segment(
    text: String,
    selected: Boolean,
    selectedColor: Color,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    val c = CampanasTheme.colors
    val shape = CampanasTheme.shapes.small
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .heightIn(min = 44.dp)
            .widthIn(min = 56.dp)
            .clip(shape)
            .selectable(selected = selected, enabled = enabled, role = Role.RadioButton, onClick = onClick)
            .background(if (selected) selectedColor else c.surface, shape)
            .then(if (selected) Modifier else Modifier.border(CampanasTheme.sizes.borderThin, c.outline, shape))
            .padding(horizontal = CampanasTheme.spacing.xl, vertical = CampanasTheme.spacing.sm),
    ) {
        Text(
            text = text,
            style = CampanasTheme.typography.button,
            color = if (selected) c.onPrimary else c.text,
        )
    }
}

/**
 * Switch 46×26; oscuro al activarse (selección, como el resto del sistema). Sin semántica propia: se usa dentro de
 * un contenedor `toggleable` (ver [SwitchRow]).
 */
@Composable
fun CampanasSwitch(checked: Boolean, modifier: Modifier = Modifier, enabled: Boolean = true) {
    val c = CampanasTheme.colors
    val reduced = CampanasTheme.reducedMotion
    val track by animateColorAsState(
        targetValue = if (checked) c.inverseSurface else c.switchTrackOff,
        animationSpec = if (reduced) snap() else tween(150),
        label = "switchTrack",
    )
    val thumbX by animateDpAsState(
        targetValue = if (checked) 23.dp else 3.dp,
        animationSpec = if (reduced) snap() else tween(150),
        label = "switchThumb",
    )
    Box(
        modifier = modifier
            .size(width = 46.dp, height = 26.dp)
            .background(if (enabled) track else c.outline, CampanasTheme.shapes.pill),
    ) {
        Box(
            Modifier
                .offset { IntOffset(thumbX.roundToPx(), 3.dp.roundToPx()) }
                .size(20.dp)
                .background(c.surface, CircleShape),
        )
    }
}

/** Fila con título, descripción y switch. Toda la fila es el control. */
@Composable
fun SwitchRow(
    title: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    Surface(
        shape = CampanasTheme.shapes.item,
        color = c.surface,
        border = BorderStroke(CampanasTheme.sizes.borderThin, c.outline),
        modifier = modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .toggleable(value = checked, enabled = enabled, role = Role.Switch, onValueChange = onCheckedChange),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg),
            modifier = Modifier.padding(horizontal = CampanasTheme.spacing.xl, vertical = 13.dp),
        ) {
            Column(Modifier.weight(1f)) {
                Text(text = title, style = CampanasTheme.typography.value, color = c.text)
                if (description != null) {
                    Text(
                        text = description,
                        style = CampanasTheme.typography.bodySmall,
                        color = c.textSecondary,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
            }
            CampanasSwitch(checked = checked, enabled = enabled)
        }
    }
}

/** Casilla con texto: "Leí y entendí lo que estoy firmando". */
@Composable
fun CheckboxRow(
    text: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
        modifier = modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.small)
            .toggleable(value = checked, enabled = enabled, role = Role.Checkbox, onValueChange = onCheckedChange)
            .padding(vertical = 2.dp),
    ) {
        Checkbox(
            checked = checked,
            onCheckedChange = null,
            enabled = enabled,
            colors = CheckboxDefaults.colors(
                checkedColor = c.inverseSurface,
                uncheckedColor = c.outlineStrong,
                checkmarkColor = c.onInverseSurface,
            ),
        )
        Text(text = text, style = CampanasTheme.typography.bodyMedium, color = c.text, modifier = Modifier.weight(1f))
    }
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun SelectionPreview() {
    CampanasTheme {
        Column(
            verticalArrangement = Arrangement.spacedBy(14.dp),
            modifier = Modifier
                .background(CampanasTheme.colors.background)
                .padding(16.dp),
        ) {
            FieldLabel("Sexo")
            SingleChoiceChips(
                options = persistentListOf("Femenino", "Masculino"),
                selected = "Femenino",
                onSelect = {},
                optionLabel = { it },
            )
            MultiChoiceChips(
                options = persistentListOf("Charla", "Tamizaje", "Consejería"),
                selected = persistentSetOf("Tamizaje", "Consejería"),
                onToggle = {},
                optionLabel = { it },
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                YesNoSegmented(value = true, onValueChange = {})
                YesNoSegmented(value = false, onValueChange = {})
                YesNoSegmented(value = null, onValueChange = {})
            }
            SwitchRow(
                title = "¿Recibió la prueba?",
                description = "Se le entregó el kit de tamizaje.",
                checked = true,
                onCheckedChange = {},
            )
            SwitchRow(title = "Tiene seguro", checked = false, onCheckedChange = {})
            CheckboxRow(text = "Leí y entendí lo que estoy firmando.", checked = true, onCheckedChange = {})
        }
    }
}
