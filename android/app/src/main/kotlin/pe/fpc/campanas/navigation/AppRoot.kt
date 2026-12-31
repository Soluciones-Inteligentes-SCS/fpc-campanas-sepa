package pe.fpc.campanas.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.systemBarsPadding
import android.view.View
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.AppViewModel
import pe.fpc.campanas.SessionUi
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.UserRole
import pe.fpc.campanas.core.navigation.CampaignKey
import pe.fpc.campanas.core.navigation.LoginKey
import pe.fpc.campanas.core.navigation.MainKey
import pe.fpc.campanas.core.navigation.ParticipantKey
import pe.fpc.campanas.core.navigation.RegistrationKey
import pe.fpc.campanas.core.navigation.SectionEditKey
import pe.fpc.campanas.core.navigation.TopLevelTab
import pe.fpc.campanas.core.navigation.WelcomeKey
import pe.fpc.campanas.feature.auth.login.LoginRoot
import pe.fpc.campanas.feature.auth.session.AccessEndedScreen
import pe.fpc.campanas.feature.auth.session.WelcomeScreen
import pe.fpc.campanas.feature.records.ParticipantNavigation
import pe.fpc.campanas.feature.records.ParticipantRoot
import pe.fpc.campanas.feature.records.ParticipantsRoot
import pe.fpc.campanas.feature.registration.RegistrationArgs
import pe.fpc.campanas.feature.registration.RegistrationRoot
import pe.fpc.campanas.feature.registration.edit.GroupTestSheet
import pe.fpc.campanas.feature.registration.edit.SectionEditArgs
import pe.fpc.campanas.feature.registration.edit.SectionEditRoot
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.UUID
import kotlin.time.Instant

/**
 * Pila raíz. Sin sesión, el ingreso (correo y contraseña, luego el código de la campaña). Al
 * ingresar, la bienvenida y después la app con barra inferior, también sin red. El registro, la
 * ficha y sus partes van encima de la app, sin barra inferior.
 */
@Composable
fun AppRoot(onFirstContent: () -> Unit = {}, viewModel: AppViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val session = state.session

    when (session) {
        // Mientras se lee la sesión sigue la pantalla de inicio del sistema (MainActivity).
        SessionUi.Loading -> {
            Box(Modifier.fillMaxSize().background(Color.White))
            return
        }
        is SessionUi.Ended -> {
            LaunchedEffect(Unit) { onFirstContent() }
            AccessEndedScreen(longDate(session.endedAt), state.sync.pending + state.sync.problems, onLoginAgain = viewModel::loginAgain)
            return
        }
        else -> Unit
    }

    val loggedIn = session is SessionUi.LoggedIn
    val backStack = rememberNavBackStack(if (loggedIn) MainKey else LoginKey)
    var tab by rememberSaveable { mutableStateOf(TopLevelTab.TODAY) }

    // Al iniciar o cerrar sesión se reemplaza la pila completa (no se vuelve atrás al ingreso).
    LaunchedEffect(loggedIn) {
        val first = backStack.firstOrNull()
        when {
            loggedIn && first == LoginKey -> backStack.resetTo(WelcomeKey)
            loggedIn && first != MainKey && first != WelcomeKey -> backStack.resetTo(MainKey)
            !loggedIn && first != LoginKey -> backStack.resetTo(LoginKey)
        }
        if (!loggedIn) tab = TopLevelTab.TODAY
    }

    // Ingreso, bienvenida o una pantalla restaurada no esperan datos de Inicio: se muestran ya.
    // Inicio avisa por su cuenta cuando tiene lo último guardado.
    val top = backStack.lastOrNull()
    LaunchedEffect(top) { if (top != MainKey) onFirstContent() }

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

    fun section(recordId: String, section: RecordSection, showResult: Boolean = false, restart: Boolean = false) {
        backStack.add(SectionEditKey(recordId, section.wire, showResult, restart))
    }

    val participantNav = object : ParticipantNavigation {
        override fun back() = back()
        override fun person(recordId: String) = register(activityId = "", recordId = recordId)
        override fun section(recordId: String, section: RecordSection, showResult: Boolean, restart: Boolean) =
            section(recordId, section, showResult, restart)
        override fun open(recordId: String) = openRecord(recordId)
        override fun register(activityId: String, type: String, document: String) = register(activityId, type = type, document = document)
    }

    // El gestor de contraseñas solo debe ofrecerse en el ingreso: en el registro confunde el
    // documento y el nombre con un usuario y una contraseña.
    val view = LocalView.current
    val onLogin = backStack.lastOrNull() == LoginKey
    DisposableEffect(view, onLogin) {
        view.importantForAutofill = if (onLogin) View.IMPORTANT_FOR_AUTOFILL_AUTO else View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
        onDispose { }
    }

    val reducedMotion = CampanasTheme.reducedMotion
    NavDisplay(
        backStack = backStack,
        onBack = { back() },
        transitionSpec = { pageForward(reducedMotion) },
        popTransitionSpec = { pageBack(reducedMotion) },
        predictivePopTransitionSpec = { pageBack(reducedMotion) },
        entryDecorators = listOf(
            rememberSaveableStateHolderNavEntryDecorator(),
            rememberViewModelStoreNavEntryDecorator(),
        ),
        entryProvider = entryProvider {
            entry<LoginKey> { LoginRoot() }
            entry<WelcomeKey> {
                val s = session as? SessionUi.LoggedIn
                WelcomeScreen(
                    firstName = s?.user?.name?.substringBefore(' ').orEmpty(),
                    email = s?.user?.email.orEmpty(),
                    role = when (s?.user?.role) {
                        UserRole.COORDINATOR -> "Coordinador"
                        UserRole.ADMINISTRATOR -> "Administrador"
                        else -> "Promotor"
                    },
                    until = s?.accessUntil?.let(::longDate),
                    onStart = { backStack.resetTo(MainKey) },
                )
            }
            entry<MainKey> {
                MainScreen(
                    onFirstContent = onFirstContent,
                    tab = tab,
                    onTabChange = { tab = it },
                    onStartRegistration = { activity, draft -> register(activity, draft) },
                    onRegister = { activity, type, document -> register(activity, type = type, document = document) },
                    onOpenRecord = ::openRecord,
                    onOpenCampaign = { backStack.add(CampaignKey(it)) },
                )
            }
            entry<CampaignKey> { key ->
                ParticipantsRoot(
                    onOpenRecord = ::openRecord,
                    onRegister = { activity, type, document -> register(activity, type = type, document = document) },
                    campaignId = key.campaignId,
                    onBack = ::back,
                    modifier = Modifier.background(Color.White).systemBarsPadding(),
                )
            }
            entry<RegistrationKey> { key ->
                RegistrationRoot(
                    args = RegistrationArgs(key.activityId, key.recordId, key.documentType, key.document),
                    key = key.session,
                    onExit = ::back,
                    onOpenRecord = { back(); openRecord(it) },
                    onRegisterAnother = { back(); register(it) },
                    onOpenSection = { id, s -> section(id, s) },
                )
            }
            entry<ParticipantKey> { key ->
                ParticipantRoot(key.recordId, participantNav, groupTestSheet = { id, dismiss -> GroupTestSheet(id, dismiss) })
            }
            entry<SectionEditKey> { key ->
                val section = requireNotNull(RecordSection.fromWire(key.section))
                SectionEditRoot(
                    SectionEditArgs(key.recordId, section, key.showResult, key.restart),
                    onClose = ::back,
                    onSaved = ::back,
                    onOpenConsent = { back(); section(key.recordId, RecordSection.CONSENT) },
                )
            }
        },
    )
}

private fun NavBackStack<NavKey>.resetTo(root: NavKey) {
    clear()
    add(root)
}

private fun longDate(instant: Instant): String =
    java.time.Instant.ofEpochMilli(instant.toEpochMilliseconds()).atZone(java.time.ZoneId.systemDefault())
        .format(DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", Locale.forLanguageTag("es-PE")))
