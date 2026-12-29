package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.collections.immutable.ImmutableList
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone

/**
 * Encabezado de la app: logo, nombre y rol del usuario, y estado de conexión.
 * [logo] es un slot porque el logo oficial de la FPC está pendiente (P31).
 */
@Composable
fun AppTopBar(
    userName: String,
    userRole: String,
    status: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    logo: (@Composable () -> Unit)? = null,
    /** Toque sobre el usuario (p. ej. para cerrar sesión). */
    onUserClick: (() -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    Row(
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .fillMaxWidth()
            .background(c.surface)
            .statusBarsPadding()
            .padding(start = CampanasTheme.spacing.xxl, end = CampanasTheme.spacing.xxl, top = 14.dp, bottom = 10.dp),
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(9.dp),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .weight(1f, fill = false)
                .clip(CampanasTheme.shapes.small)
                .then(if (onUserClick != null) Modifier.clickable(role = Role.Button, onClick = onUserClick) else Modifier)
                .heightIn(min = 48.dp)
                .padding(end = CampanasTheme.spacing.sm),
        ) {
            logo?.invoke()
            Column(Modifier.semantics(mergeDescendants = true) {}) {
                Text(text = userName, style = CampanasTheme.typography.value, color = c.text, maxLines = 1)
                Text(
                    text = userRole,
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                    maxLines = 1,
                )
            }
        }
        status()
    }
}

/**
 * Encabezado de cada vista: título, subtítulo, chip de campaña y progreso de pasos,
 * con separador inferior.
 */
@Composable
fun ScreenHeader(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    campaign: String? = null,
    progress: Pair<Int, Int>? = null,
) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier.fillMaxWidth().background(c.surface)) {
        Column(Modifier.padding(start = spacing.page, end = spacing.page, top = spacing.xxs, bottom = spacing.lg)) {
            Text(
                text = title,
                style = CampanasTheme.typography.titleMedium,
                color = c.heading,
                modifier = Modifier.semantics { heading() },
            )
            if (subtitle != null) {
                Text(
                    text = subtitle,
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                    modifier = Modifier.padding(top = 2.dp),
                )
            }
            if (campaign != null) {
                MetaTag(text = campaign, modifier = Modifier.padding(top = spacing.sm))
            }
            if (progress != null) {
                StepProgress(
                    completed = progress.first,
                    total = progress.second,
                    modifier = Modifier.padding(top = spacing.md),
                )
            }
        }
        HorizontalLine()
    }
}

/** Paso del indicador del encabezado de acceso. */
@Immutable
data class AuthStep(val label: String, val active: Boolean)

/**
 * Encabezado rojo de las pantallas de acceso, con degradado, logo, título y pasos.
 */
@Composable
fun AuthHeader(
    title: String,
    subtitle: String,
    steps: ImmutableList<AuthStep>,
    modifier: Modifier = Modifier,
    logo: (@Composable () -> Unit)? = null,
) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    val hero = CampanasTheme.radii.hero
    val shape = androidx.compose.foundation.shape.RoundedCornerShape(bottomStart = hero, bottomEnd = hero)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(Brush.linearGradient(listOf(c.primary, c.primaryStrong)), shape)
            .statusBarsPadding()
            .padding(start = spacing.auth, end = spacing.auth, top = 30.dp, bottom = spacing.auth),
    ) {
        if (logo != null) {
            Surface(
                color = c.surface,
                shape = CampanasTheme.shapes.card,
                shadowElevation = 6.dp,
                modifier = Modifier.padding(bottom = spacing.xl),
            ) {
                Box(Modifier.padding(horizontal = spacing.md, vertical = spacing.sm)) { logo() }
            }
        }
        Text(
            text = title,
            style = CampanasTheme.typography.titleLarge,
            color = c.onPrimary,
            modifier = Modifier.semantics { heading() },
        )
        Text(
            text = subtitle,
            style = CampanasTheme.typography.bodySmall,
            color = c.onPrimary.copy(alpha = 0.86f),
            modifier = Modifier.padding(top = spacing.xs),
        )
        Row(
            horizontalArrangement = Arrangement.spacedBy(spacing.xs),
            modifier = Modifier.padding(top = spacing.xxl),
        ) {
            steps.forEach { step ->
                val color = if (step.active) c.onPrimary else c.onPrimary.copy(alpha = 0.7f)
                Row(
                    horizontalArrangement = Arrangement.spacedBy(spacing.xs),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f),
                ) {
                    Text(text = step.label, style = CampanasTheme.typography.caption, color = color)
                    Box(
                        Modifier
                            .weight(1f)
                            .height(CampanasTheme.sizes.stepBar)
                            .background(
                                if (step.active) c.onPrimary else c.onPrimary.copy(alpha = 0.3f),
                                CampanasTheme.shapes.pill,
                            ),
                    )
                }
            }
        }
    }
}

@Immutable
data class BottomNavItem(
    val label: String,
    val icon: ImageVector,
    /** Número del badge; 0 lo oculta. */
    val badge: Int = 0,
)

/**
 * Barra inferior de 3 destinos con badge numérico. El destino activo va oscuro (como la
 * pestaña activa del front); el rojo queda para el badge de pendientes.
 */
@Composable
fun CampanasBottomNav(
    items: ImmutableList<BottomNavItem>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = CampanasTheme.colors
    Column(modifier = modifier.fillMaxWidth().background(c.surface)) {
        HorizontalLine()
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .selectableGroup()
                .windowInsetsPadding(WindowInsets.navigationBars)
                .padding(top = 6.dp, bottom = 10.dp),
        ) {
            items.forEachIndexed { index, item ->
                val selected = index == selectedIndex
                val color = if (selected) c.text else c.textSecondary
                val badgeText = if (item.badge > 0) {
                    pluralStringResource(R.plurals.ds_badge_count, item.badge, item.badge)
                } else {
                    null
                }
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(3.dp),
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp)
                        .selectable(selected = selected, role = Role.Tab, onClick = { onSelect(index) })
                        .semantics { if (badgeText != null) stateDescription = badgeText }
                        .padding(vertical = 6.dp),
                ) {
                    Box {
                        Icon(item.icon, contentDescription = null, tint = color, modifier = Modifier.size(CampanasTheme.sizes.icon))
                        if (item.badge > 0) {
                            Badge(
                                count = item.badge,
                                modifier = Modifier
                                    .align(Alignment.TopStart)
                                    .offset(x = 16.dp, y = (-4).dp),
                            )
                        }
                    }
                    Text(
                        text = item.label,
                        style = if (selected) CampanasTheme.typography.caption.copy(fontWeight = FontWeight.SemiBold) else CampanasTheme.typography.caption,
                        color = color,
                    )
                }
            }
        }
    }
}

/** Badge numérico: rojo de la marca, porque marca algo pendiente que atender. */
@Composable
fun Badge(count: Int, modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .heightIn(min = 16.dp)
            .widthIn(min = 16.dp)
            .background(c.primary, CampanasTheme.shapes.pill)
            .padding(horizontal = CampanasTheme.spacing.xxs),
    ) {
        Text(
            text = if (count > 99) "99+" else count.toString(),
            style = CampanasTheme.typography.micro.copy(fontSize = 10.sp, lineHeight = 16.sp, fontWeight = FontWeight.SemiBold),
            color = c.onPrimary,
        )
    }
}

/**
 * Hoja modal inferior: sincronizar, editar campaña, derivar a SEPA. El contenido recibe
 * padding y la hoja respeta la barra de navegación.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CampanasBottomSheet(
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismissRequest,
        sheetState = sheetState,
        shape = CampanasTheme.shapes.sheet,
        containerColor = c.surface,
        contentColor = c.text,
        scrimColor = c.scrim,
        tonalElevation = 0.dp,
        dragHandle = null,
        modifier = modifier,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = spacing.page, end = spacing.page, top = 20.dp, bottom = 28.dp),
        ) {
            Text(
                text = title,
                style = CampanasTheme.typography.titleMedium,
                color = c.heading,
                modifier = Modifier.semantics { heading() },
            )
            if (description != null) {
                Text(
                    text = description,
                    style = CampanasTheme.typography.bodyMedium,
                    color = c.textSecondary,
                    modifier = Modifier.padding(top = spacing.xs, bottom = spacing.xl),
                )
            } else {
                Spacer(Modifier.height(spacing.xl))
            }
            content()
        }
    }
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun StructurePreview() {
    CampanasTheme {
        Column(Modifier.background(CampanasTheme.colors.background)) {
            AuthHeader(
                title = "Iniciar sesión",
                subtitle = "Fundación Peruana de Cáncer · Campañas de salud",
                steps = persistentListOf(AuthStep("1 Credenciales", true), AuthStep("2 Código", false)),
                logo = { LogoPlaceholder() },
            )
            AppTopBar(
                userName = "Rosa Medina",
                userRole = "Promotora",
                status = { SyncStatusPill("Todo enviado", Tone.Green, {}) },
                logo = { LogoPlaceholder() },
            )
            ScreenHeader(
                title = "Datos del beneficiario",
                campaign = "CAM-2026-014 · Lima Norte",
                progress = 1 to 5,
            )
            Spacer(Modifier.height(40.dp))
            CampanasBottomNav(
                items = persistentListOf(
                    BottomNavItem("Campañas", CampanasIcons.Campaigns),
                    BottomNavItem("Registros", CampanasIcons.Records, badge = 3),
                    BottomNavItem("Contactar", CampanasIcons.Call, badge = 12),
                ),
                selectedIndex = 0,
                onSelect = {},
            )
        }
    }
}

/** Marca provisional mientras llega el logo oficial (P31). */
@Composable
fun LogoPlaceholder(modifier: Modifier = Modifier) {
    val c = CampanasTheme.colors
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(width = 52.dp, height = 26.dp)
            .background(c.primaryContainer, CampanasTheme.shapes.small),
    ) {
        Text(
            text = "FPC",
            style = CampanasTheme.typography.caption.copy(fontWeight = FontWeight.SemiBold),
            color = c.primary,
        )
    }
}
