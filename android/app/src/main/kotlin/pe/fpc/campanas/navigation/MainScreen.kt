package pe.fpc.campanas.navigation

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.component.CampanasSnackbarHost
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.FpcMotion
import pe.fpc.campanas.core.navigation.TopLevelTab
import pe.fpc.campanas.feature.campaigns.home.HomeRoot
import pe.fpc.campanas.feature.campaigns.list.CampaignsRoot
import pe.fpc.campanas.feature.campaigns.more.MoreRoot
import pe.fpc.campanas.feature.records.ParticipantsRoot

/** App con barra inferior: Inicio, Campañas, Participantes y Más. Cada pestaña conserva su estado. */
@Composable
fun MainScreen(
    tab: TopLevelTab,
    onTabChange: (TopLevelTab) -> Unit,
    onStartRegistration: (activityId: String, recordId: String?) -> Unit,
    onRegister: (activityId: String, type: String?, document: String?) -> Unit,
    onOpenRecord: (String) -> Unit,
    onOpenCampaign: (String) -> Unit,
    onFirstContent: () -> Unit = {},
) {
    val tabStates = rememberSaveableStateHolder()
    val snackbarHostState = remember { SnackbarHostState() }
    val reduced = CampanasTheme.reducedMotion
    BackHandler(enabled = tab != TopLevelTab.TODAY) { onTabChange(TopLevelTab.TODAY) }
    // Solo Inicio espera sus datos; si la app abre en otra pestaña, se muestra ya.
    LaunchedEffect(Unit) { if (tab != TopLevelTab.TODAY) onFirstContent() }

    Scaffold(
        containerColor = Color.White,
        contentWindowInsets = WindowInsets(0),
        bottomBar = { BottomBar(tab, onTabChange) },
        snackbarHost = { CampanasSnackbarHost(snackbarHostState) },
    ) { padding ->
        // Entre pestañas no hay dirección: un fundido corto, lo nuevo llega con la curva común.
        AnimatedContent(
            targetState = tab,
            transitionSpec = {
                if (reduced) {
                    fadeIn(snap()) togetherWith fadeOut(snap())
                } else {
                    fadeIn(tween(FpcMotion.TAB, easing = FpcMotion.Ease)) togetherWith
                        fadeOut(tween(FpcMotion.TEXT_SWAP, easing = FpcMotion.Ease))
                }
            },
            label = "tab",
        ) { current ->
            tabStates.SaveableStateProvider(current) {
                val modifier = Modifier.fillMaxSize().background(Color.White).padding(padding).statusBarsPadding()
                when (current) {
                    TopLevelTab.TODAY -> HomeRoot(snackbarHostState, onStartRegistration, modifier, onFirstContent)
                    TopLevelTab.CAMPAIGNS -> CampaignsRoot(onOpen = onOpenCampaign, modifier = modifier)
                    TopLevelTab.PARTICIPANTS -> ParticipantsRoot(onOpenRecord, onRegister, modifier)
                    TopLevelTab.MORE -> MoreRoot(modifier)
                }
            }
        }
    }
}

private data class TabItem(val tab: TopLevelTab, val label: String, val icon: ImageVector)

private val Tabs = listOf(
    TabItem(TopLevelTab.TODAY, "Inicio", FpcIcons.Home),
    TabItem(TopLevelTab.CAMPAIGNS, "Campañas", FpcIcons.Calendar),
    TabItem(TopLevelTab.PARTICIPANTS, "Participantes", FpcIcons.People),
    TabItem(TopLevelTab.MORE, "Más", FpcIcons.More),
)

private val PillWidth = 58.dp
private val PillHeight = 30.dp
private val PillTop = 9.dp

/**
 * Barra inferior. La píldora gris de la pestaña activa es una sola y se desliza a la nueva
 * pestaña («Tabs sliding» de transitions.dev), en vez de apagarse en una y encenderse en otra.
 */
@Composable
private fun BottomBar(selected: TopLevelTab, onSelect: (TopLevelTab) -> Unit) {
    val reduced = CampanasTheme.reducedMotion
    Column(Modifier.fillMaxWidth().background(Color.White).navigationBarsPadding()) {
        Hairline()
        BoxWithConstraints(Modifier.fillMaxWidth().height(64.dp)) {
            val cell = maxWidth / Tabs.size
            val index = Tabs.indexOfFirst { it.tab == selected }.coerceAtLeast(0)
            val pillX by animateDpAsState(
                targetValue = cell * index + (cell - PillWidth) / 2,
                animationSpec = if (reduced) snap() else tween(FpcMotion.TAB, easing = FpcMotion.Ease),
                label = "tabPill",
            )
            Box(
                Modifier
                    .offset(x = pillX, y = PillTop)
                    .size(PillWidth, PillHeight)
                    .background(Fpc.Soft, CircleShape),
            )
            Row(Modifier.fillMaxSize()) {
                Tabs.forEach { item ->
                    val on = item.tab == selected
                    Column(
                        Modifier
                            .weight(1f)
                            .fillMaxSize()
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                role = Role.Tab,
                            ) { onSelect(item.tab) },
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(Modifier.padding(top = PillTop).height(PillHeight), contentAlignment = Alignment.Center) {
                            Icon(item.icon, null, tint = if (on) Fpc.Ink else Fpc.Text3, modifier = Modifier.size(22.dp))
                        }
                        Text(
                            item.label,
                            style = if (on) Fpc.MetaStrong else Fpc.Meta,
                            color = if (on) Fpc.Ink else Fpc.Text3,
                            modifier = Modifier.padding(top = 2.dp),
                        )
                    }
                }
            }
        }
    }
}
