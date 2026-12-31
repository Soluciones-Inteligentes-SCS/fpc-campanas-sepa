package pe.fpc.campanas.navigation

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.component.CampanasSnackbarHost
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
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
) {
    val tabStates = rememberSaveableStateHolder()
    val snackbarHostState = remember { SnackbarHostState() }
    BackHandler(enabled = tab != TopLevelTab.TODAY) { onTabChange(TopLevelTab.TODAY) }

    Scaffold(
        containerColor = Color.White,
        contentWindowInsets = WindowInsets(0),
        bottomBar = { BottomBar(tab, onTabChange) },
        snackbarHost = { CampanasSnackbarHost(snackbarHostState) },
    ) { padding ->
        tabStates.SaveableStateProvider(tab) {
            val modifier = Modifier.fillMaxSize().padding(padding).statusBarsPadding()
            when (tab) {
                TopLevelTab.TODAY -> HomeRoot(snackbarHostState, onStartRegistration, modifier)
                TopLevelTab.CAMPAIGNS -> CampaignsRoot(onOpen = onOpenCampaign, modifier = modifier)
                TopLevelTab.PARTICIPANTS -> ParticipantsRoot(onOpenRecord, onRegister, modifier)
                TopLevelTab.MORE -> MoreRoot(modifier)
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

@Composable
private fun BottomBar(selected: TopLevelTab, onSelect: (TopLevelTab) -> Unit) {
    Column(Modifier.fillMaxWidth().background(Color.White).navigationBarsPadding()) {
        Hairline()
        Row(Modifier.fillMaxWidth().height(64.dp)) {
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
                    verticalArrangement = androidx.compose.foundation.layout.Arrangement.Center,
                ) {
                    Row(
                        Modifier.clip(CircleShape).background(if (on) Fpc.Soft else Color.Transparent).padding(horizontal = 18.dp, vertical = 4.dp),
                    ) {
                        Icon(item.icon, null, tint = if (on) Fpc.Ink else Fpc.Text3, modifier = Modifier.size(22.dp))
                    }
                    Text(item.label, style = if (on) Fpc.MetaStrong else Fpc.Meta, color = if (on) Fpc.Ink else Fpc.Text3, modifier = Modifier.padding(top = 2.dp))
                }
            }
        }
    }
}

@Suppress("unused")
private val Unused = Modifier.width(0.dp)
