package pe.fpc.campanas.navigation

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.navigation3.runtime.NavKey
import kotlinx.collections.immutable.persistentListOf
import pe.fpc.campanas.AppState
import pe.fpc.campanas.R
import pe.fpc.campanas.core.designsystem.component.AppTopBar
import pe.fpc.campanas.core.designsystem.component.BottomNavItem
import pe.fpc.campanas.core.designsystem.component.CampanasBottomNav
import pe.fpc.campanas.core.designsystem.component.CampanasSnackbarHost
import pe.fpc.campanas.core.designsystem.component.LogoPlaceholder
import pe.fpc.campanas.core.designsystem.component.SyncStatusPill
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.model.UserRole
import pe.fpc.campanas.core.navigation.AccountKey
import pe.fpc.campanas.core.navigation.CampaignKey
import pe.fpc.campanas.core.navigation.DaySummaryKey
import pe.fpc.campanas.core.navigation.SectionEditKey
import pe.fpc.campanas.core.navigation.SyncKey
import pe.fpc.campanas.core.navigation.TopLevelTab
import pe.fpc.campanas.feature.campaigns.home.HomeRoot
import pe.fpc.campanas.feature.campaigns.list.CampaignsRoot
import pe.fpc.campanas.feature.campaigns.sync.syncLabel
import pe.fpc.campanas.feature.contact.FollowUpRoot
import pe.fpc.campanas.feature.records.ParticipantsRoot

/** App con barra inferior. Cada pestaña conserva su estado (scroll, etc.) al cambiar. */
@Composable
fun MainScreen(
    user: User,
    state: AppState,
    tab: TopLevelTab,
    onTabChange: (TopLevelTab) -> Unit,
    onStartRegistration: (activityId: String, recordId: String?) -> Unit,
    onRegister: (activityId: String, type: String, document: String) -> Unit,
    onOpenRecord: (String) -> Unit,
    onNavigate: (NavKey) -> Unit,
) {
    val tabStates = rememberSaveableStateHolder()
    val snackbarHostState = remember { SnackbarHostState() }
    BackHandler(enabled = tab != TopLevelTab.TODAY) { onTabChange(TopLevelTab.TODAY) }

    val (label, tone) = syncLabel(state.sync)

    Scaffold(
        containerColor = CampanasTheme.colors.background,
        topBar = {
            AppTopBar(
                userName = user.name,
                userRole = stringResource(user.role.label()),
                status = { SyncStatusPill(label, tone, onClick = { onNavigate(SyncKey) }) },
                logo = { LogoPlaceholder() },
                onUserClick = { onNavigate(AccountKey) },
            )
        },
        bottomBar = {
            CampanasBottomNav(
                items = persistentListOf(
                    BottomNavItem(stringResource(R.string.tab_today), CampanasIcons.Today),
                    BottomNavItem(stringResource(R.string.tab_campaigns), CampanasIcons.Campaigns),
                    BottomNavItem(stringResource(R.string.tab_records), CampanasIcons.People),
                    BottomNavItem(stringResource(R.string.tab_contact), CampanasIcons.FollowUp),
                ),
                selectedIndex = tab.ordinal,
                onSelect = { onTabChange(TopLevelTab.entries[it]) },
            )
        },
        snackbarHost = { CampanasSnackbarHost(snackbarHostState) },
    ) { padding ->
        tabStates.SaveableStateProvider(tab) {
            val modifier = Modifier
                .fillMaxSize()
                .padding(padding)
            when (tab) {
                TopLevelTab.TODAY -> HomeRoot(
                    snackbarHostState = snackbarHostState,
                    onStartRegistration = onStartRegistration,
                    onOpenRecord = onOpenRecord,
                    onOpenParticipants = { onTabChange(TopLevelTab.PARTICIPANTS) },
                    onOpenDaySummary = { onNavigate(DaySummaryKey) },
                    modifier = modifier,
                )
                TopLevelTab.CAMPAIGNS -> CampaignsRoot(
                    onOpen = { onNavigate(CampaignKey(it)) },
                    modifier = modifier,
                )
                TopLevelTab.PARTICIPANTS -> ParticipantsRoot(onOpenRecord, onRegister, modifier)
                TopLevelTab.FOLLOW_UP -> FollowUpRoot(
                    onOpen = onOpenRecord,
                    onEditContact = { onNavigate(SectionEditKey(it, RecordSection.CONTACT.wire)) },
                    modifier = modifier,
                )
            }
        }
    }
}

private fun UserRole.label(): Int = when (this) {
    UserRole.PROMOTER -> R.string.role_promoter
    UserRole.COORDINATOR -> R.string.role_coordinator
    UserRole.ADMINISTRATOR -> R.string.role_administrator
}
