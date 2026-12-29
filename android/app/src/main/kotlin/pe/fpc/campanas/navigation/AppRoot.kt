package pe.fpc.campanas.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import java.util.UUID
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.AppViewModel
import pe.fpc.campanas.SessionUi
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.navigation.AccountKey
import pe.fpc.campanas.core.navigation.CampaignKey
import pe.fpc.campanas.core.navigation.DaySummaryKey
import pe.fpc.campanas.core.navigation.LoginKey
import pe.fpc.campanas.core.navigation.MainKey
import pe.fpc.campanas.core.navigation.ParticipantKey
import pe.fpc.campanas.core.navigation.RegistrationKey
import pe.fpc.campanas.core.navigation.SectionEditKey
import pe.fpc.campanas.core.navigation.SyncKey
import pe.fpc.campanas.core.navigation.TopLevelTab
import pe.fpc.campanas.feature.auth.login.LoginRoot
import pe.fpc.campanas.feature.auth.pin.PinMode
import pe.fpc.campanas.feature.auth.pin.PinRoot
import pe.fpc.campanas.feature.campaigns.list.CampaignDetailRoot
import pe.fpc.campanas.feature.campaigns.sync.AccountRoot
import pe.fpc.campanas.feature.campaigns.sync.DaySummaryRoot
import pe.fpc.campanas.feature.campaigns.sync.SyncRoot
import pe.fpc.campanas.feature.records.ParticipantRoot
import pe.fpc.campanas.feature.registration.RegistrationArgs
import pe.fpc.campanas.feature.registration.RegistrationRoot
import pe.fpc.campanas.feature.registration.edit.SectionEditArgs
import pe.fpc.campanas.feature.registration.edit.SectionEditRoot

/**
 * Pila raíz. La sesión decide el destino: sin sesión, el ingreso con código de campaña;
 * con sesión, primero el PIN (crear o escribir) y luego la app con barra inferior (también
 * sin red, RF-03). El registro y el detalle van encima de la app,
 * sin barra inferior.
 */
@Composable
fun AppRoot(viewModel: AppViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val session = state.session

    if (session is SessionUi.Loading) {
        // La sesión se lee de disco en milisegundos; mientras tanto, solo el fondo.
        Box(Modifier.fillMaxSize().background(CampanasTheme.colors.background))
        return
    }
    if (session is SessionUi.Locked) {
        PinRoot(if (session.needsNewPin) PinMode.CREATE else PinMode.UNLOCK)
        return
    }

    val loggedIn = session is SessionUi.LoggedIn
    val backStack = rememberNavBackStack(if (loggedIn) MainKey else LoginKey)
    var tab by rememberSaveable { mutableStateOf(TopLevelTab.TODAY) }

    // Al iniciar o cerrar sesión se reemplaza la pila completa (no se vuelve atrás al login).
    LaunchedEffect(loggedIn) {
        val root: NavKey = if (loggedIn) MainKey else LoginKey
        if (backStack.firstOrNull() != root) {
            backStack.resetTo(root)
            tab = TopLevelTab.TODAY
        }
    }

    fun back() {
        if (backStack.size > 1) backStack.removeLastOrNull()
    }

    fun openRecord(id: String) {
        val destination = ParticipantKey(id)
        if (destination in backStack) {
            while (backStack.last() != destination) back()
        } else {
            backStack.add(destination)
        }
    }

    fun register(activityId: String, recordId: String? = null, type: String? = null, document: String? = null) {
        backStack.add(RegistrationKey(activityId, recordId, type, document, UUID.randomUUID().toString()))
    }

    fun registerDocument(activityId: String, type: String, document: String) {
        register(activityId, type = type, document = document)
    }

    NavDisplay(
        backStack = backStack,
        onBack = { backStack.removeLastOrNull() },
        entryDecorators = listOf(
            rememberSaveableStateHolderNavEntryDecorator(),
            rememberViewModelStoreNavEntryDecorator(),
        ),
        entryProvider = entryProvider {
            entry<LoginKey> { LoginRoot() }
            entry<MainKey> {
                val user = (session as? SessionUi.LoggedIn)?.user
                if (user != null) {
                    MainScreen(
                        user = user,
                        state = state,
                        tab = tab,
                        onTabChange = { tab = it },
                        onStartRegistration = { activity, draft -> register(activity, draft) },
                        onRegister = ::registerDocument,
                        onOpenRecord = ::openRecord,
                        onNavigate = { backStack.add(it) },
                    )
                }
            }
            entry<RegistrationKey> { key ->
                RegistrationRoot(
                    args = RegistrationArgs(key.activityId, key.recordId, key.documentType, key.document),
                    key = key.session,
                    onExit = ::back,
                    onOpenRecord = { back(); openRecord(it) },
                    onRegisterAnother = { back(); register(it) },
                )
            }
            entry<ParticipantKey> { key ->
                ParticipantRoot(
                    recordId = key.recordId,
                    onBack = ::back,
                    onEdit = { id, section -> backStack.add(SectionEditKey(id, section)) },
                    onOpen = ::openRecord,
                    onRegister = ::registerDocument,
                )
            }
            entry<SectionEditKey> { key ->
                val section = requireNotNull(RecordSection.fromWire(key.section))
                SectionEditRoot(SectionEditArgs(key.recordId, section), onClose = ::back, onSaved = ::back)
            }
            entry<CampaignKey> { key ->
                CampaignDetailRoot(key.campaignId, onBack = ::back, onStartRegistration = { register(it) })
            }
            entry<SyncKey> { SyncRoot(onBack = ::back, onOpenRecord = ::openRecord) }
            entry<DaySummaryKey> { DaySummaryRoot(onBack = ::back, onOpenRecord = ::openRecord) }
            entry<AccountKey> { AccountRoot(onBack = ::back) }
        },
    )
}

private fun NavBackStack<NavKey>.resetTo(root: NavKey) {
    clear()
    add(root)
}
