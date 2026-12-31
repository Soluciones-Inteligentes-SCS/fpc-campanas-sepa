package pe.fpc.campanas.feature.campaigns.home

import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.pulltorefresh.PullToRefreshDefaults
import androidx.compose.material3.pulltorefresh.rememberPullToRefreshState
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import pe.fpc.campanas.core.designsystem.component.Skeleton
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.FpcMotion
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.SwapText
import pe.fpc.campanas.core.designsystem.component.Callout
import pe.fpc.campanas.core.designsystem.component.ChoiceRow
import pe.fpc.campanas.core.designsystem.component.EmptyBlock
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcSheet
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.ui.ObserveAsEvents

@Composable
fun HomeRoot(
    snackbarHostState: SnackbarHostState,
    onStartRegistration: (activityId: String, recordId: String?) -> Unit,
    modifier: Modifier = Modifier,
    onFirstContent: () -> Unit = {},
    viewModel: HomeViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    // Ya leyó lo guardado en el teléfono: la app puede quitar la pantalla de inicio del sistema.
    LaunchedEffect(state.loading) { if (!state.loading) onFirstContent() }
    val resources = LocalContext.current.resources
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is HomeEvent.StartRegistration -> onStartRegistration(event.activityId, event.recordId)
        }
    }
    LaunchedEffect(state.message) {
        val message = state.message ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(message.asString(resources))
        viewModel.onAction(HomeAction.OnMessageShown)
    }
    HomeScreen(state, viewModel::onAction, modifier)
}

@Composable
fun HomeScreen(state: HomeState, onAction: (HomeAction) -> Unit, modifier: Modifier = Modifier) {
    // Lo normal es que la pantalla de inicio del sistema cubra la lectura. Si tarda más, un
    // esqueleto en vez de estados vacíos falsos, y luego el contenido aparece con un fundido.
    Crossfade(
        targetState = state.loading,
        animationSpec = if (CampanasTheme.reducedMotion) snap() else tween(FpcMotion.REVEAL, easing = FpcMotion.Ease),
        modifier = modifier,
        label = "homeReveal",
    ) { loading ->
        if (loading) HomeSkeleton() else HomeContent(state, onAction)
    }
}

@Composable
private fun HomeSkeleton() {
    Column(Modifier.fillMaxSize().background(Color.White).padding(horizontal = Fpc.Page)) {
        Skeleton(Modifier.padding(top = 32.dp).width(170.dp).height(16.dp), radius = 6.dp)
        Skeleton(Modifier.padding(top = 14.dp).width(210.dp).height(40.dp))
        Skeleton(Modifier.padding(top = 24.dp).fillMaxWidth().height(76.dp), radius = 24.dp)
        Skeleton(Modifier.padding(top = 28.dp).fillMaxWidth().height(200.dp), radius = 24.dp)
        Skeleton(Modifier.padding(top = 16.dp).fillMaxWidth().height(92.dp), radius = 24.dp)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HomeContent(state: HomeState, onAction: (HomeAction) -> Unit) {
    // Deslizar hacia abajo desde arriba: actualiza con el servidor, como en la mayoría de apps.
    val pull = rememberPullToRefreshState()
    PullToRefreshBox(
        isRefreshing = state.refreshing,
        onRefresh = { onAction(HomeAction.OnRefresh) },
        state = pull,
        modifier = Modifier.fillMaxSize().background(Color.White),
        indicator = {
            PullToRefreshDefaults.Indicator(
                state = pull,
                isRefreshing = state.refreshing,
                modifier = Modifier.align(Alignment.TopCenter),
                containerColor = Color.White,
                color = Fpc.Red,
            )
        },
    ) {
        HomeBody(state, onAction)
    }
}

@Composable
private fun HomeBody(state: HomeState, onAction: (HomeAction) -> Unit) {
    Column(Modifier.fillMaxSize().background(Color.White).verticalScroll(rememberScrollState())) {
        Column(Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 28.dp)) {
            Text(state.date, style = Fpc.Meta, color = Fpc.Text2)
            Text(if (state.firstName.isBlank()) "Hola" else "Hola, ${state.firstName}", style = Fpc.Display, color = Fpc.Ink, modifier = Modifier.padding(top = 4.dp))
        }
        Status(state, onAction)
        if (state.neverSynced) {
            EmptyBlock(
                FpcIcons.Download,
                "Descarga las campañas para empezar",
                "Necesitas señal solo esta vez. Después puedes registrar sin conexión.",
            ) {
                PillButton(if (state.downloading) "Descargando…" else "Descargar campañas", { onAction(HomeAction.OnDownload) }, Modifier.fillMaxWidth(), style = PillStyle.Primary, loading = state.downloading)
            }
            return@Column
        }
        state.active?.let { Active(it, onAction) }
        if (state.drafts.isNotEmpty()) {
            Text("Por terminar", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 22.dp, bottom = 12.dp))
            Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                state.drafts.forEach { d ->
                    Mini(d.name, "Registro sin guardar", "Seguir") { onAction(HomeAction.OnResumeDraft(d)) }
                }
            }
        }
        Text(
            if (state.active != null) "Tus campañas activas" else "Elige una campaña para registrar",
            style = Fpc.Section,
            color = Fpc.Ink,
            modifier = Modifier.padding(start = Fpc.Page, top = 22.dp, bottom = 12.dp),
        )
        if (state.campaigns.isEmpty()) {
            Callout("No hay campañas en curso. Tu coordinador las publica desde el portal.", Modifier.padding(horizontal = 20.dp))
        }
        Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            state.campaigns.forEach { c ->
                Mini(c.name, c.line, if (c.active) null else if (c.today.isNotEmpty()) "Activar" else "Ver", activeTag = c.active) {
                    onAction(HomeAction.OnOpenActivate(c.id))
                }
            }
        }
        if (state.upcoming.isNotEmpty()) {
            Text("Próximas", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 22.dp, bottom = 12.dp))
            Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                state.upcoming.forEach { u -> Upcoming(u) }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
    state.sheet?.let { ActivateSheet(it, state.chosen, onAction) }
}

@Composable
private fun Status(state: HomeState, onAction: (HomeAction) -> Unit) {
    val offline = !state.online
    val (bg, fg, icon) = when {
        offline -> Triple(Fpc.AmberSoft, Fpc.AmberText, FpcIcons.CloudOff)
        state.pending > 0 -> Triple(Fpc.AmberSoft, Fpc.AmberText, FpcIcons.CloudUp)
        else -> Triple(Fpc.GreenSoft, Fpc.Green, FpcIcons.CloudOk)
    }
    Row(
        Modifier.padding(start = 20.dp, end = 20.dp, top = 14.dp).fillMaxWidth().clip(RoundedCornerShape(Fpc.CardRadius)).background(Fpc.Soft).padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Box(Modifier.size(40.dp).clip(CircleShape).background(bg), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = fg, modifier = Modifier.size(22.dp))
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            SwapText(
                when {
                    offline -> "Sin conexión"
                    state.sending -> "Enviando…"
                    state.pending > 0 -> "${state.pending} ${if (state.pending == 1) "registro" else "registros"} por enviar"
                    else -> "En línea · todo enviado"
                },
                style = Fpc.Strong,
                color = Fpc.Ink,
            )
            if (offline) {
                Text(
                    if (state.pending > 0) "${state.pending} por enviar. Se enviarán solos cuando tengas señal." else "Puedes seguir registrando.",
                    style = Fpc.Meta,
                    color = Fpc.Text2,
                    modifier = Modifier.padding(top = 2.dp),
                )
            }
            if (state.problems > 0) Text("${state.problems} con problemas: revisa su ficha", style = Fpc.Meta, color = Fpc.RedText, modifier = Modifier.padding(top = 2.dp))
            SwapText(
                state.lastSync?.let { "Última sincronización: $it" } ?: "Todavía no se sincronizó",
                style = Fpc.Meta,
                color = Fpc.Text2,
                modifier = Modifier.padding(top = 2.dp),
            )
        }
        if (!offline && state.pending > 0) {
            Text(
                "Enviar ahora",
                style = Fpc.MetaStrong.copy(textDecoration = if (state.sending) null else TextDecoration.Underline),
                color = if (state.sending) Fpc.Text3 else Fpc.Ink,
                modifier = Modifier.align(Alignment.CenterVertically).clickable(enabled = !state.sending) { onAction(HomeAction.OnSendNow) }.padding(6.dp),
            )
        }
    }
}

@Composable
private fun Active(a: ActiveUi, onAction: (HomeAction) -> Unit) {
    Column(
        Modifier.padding(start = 20.dp, end = 20.dp, top = 14.dp).fillMaxWidth().clip(RoundedCornerShape(Fpc.CardRadius))
            .border(1.dp, Fpc.Ink, RoundedCornerShape(Fpc.CardRadius)).padding(18.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).clip(CircleShape).background(Fpc.Red))
            Spacer(Modifier.width(6.dp))
            Text("REGISTRANDO EN", style = Fpc.Tag, color = Fpc.Red, modifier = Modifier.weight(1f))
            Text(
                "Cambiar",
                style = Fpc.MetaStrong.copy(textDecoration = TextDecoration.Underline),
                color = Fpc.Ink,
                modifier = Modifier.clip(RoundedCornerShape(6.dp)).clickable { onAction(HomeAction.OnOpenActivate(a.campaignId)) }.padding(6.dp),
            )
        }
        Text(a.campaign, style = Fpc.Big, color = Fpc.Ink, modifier = Modifier.padding(top = 8.dp))
        Text(a.activity, style = Fpc.Small, color = Fpc.Text2)
        if (a.outOfDate) Text("Esta actividad no es de hoy. Revisa que sea la correcta.", style = Fpc.Meta, color = Fpc.AmberText, modifier = Modifier.padding(top = 6.dp))
        Row(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("${a.today} registrados hoy", style = Fpc.Meta, color = Fpc.Text2)
            Text("${a.mine} tuyos", style = Fpc.Meta, color = Fpc.Text2)
        }
        PillButton(
            "Registrar participante",
            { onAction(HomeAction.OnRegister) },
            Modifier.padding(top = 14.dp).fillMaxWidth(),
            style = PillStyle.Primary,
            height = 48.dp,
            leading = FpcIcons.User,
        )
    }
}

@Composable
private fun Mini(title: String, line: String, action: String?, activeTag: Boolean = false, onClick: () -> Unit) {
    val shape = RoundedCornerShape(Fpc.CardRadius)
    Row(
        Modifier.fillMaxWidth().clip(shape).border(1.dp, Fpc.Line, shape).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = Fpc.Strong, color = Fpc.Ink)
            Text(line, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
        }
        Spacer(Modifier.width(12.dp))
        if (activeTag) {
            Text("Activa", style = Fpc.Tag, color = Fpc.Red, modifier = Modifier.clip(CircleShape).background(Fpc.RedSoft).padding(horizontal = 10.dp, vertical = 4.dp))
        } else if (action != null) {
            PillButton(action, onClick, height = 38.dp)
        }
    }
}

@Composable
private fun Upcoming(u: UpcomingUi) {
    val shape = RoundedCornerShape(Fpc.CardRadius)
    Row(
        Modifier.fillMaxWidth().clip(shape).background(Color(0xFFFBFAF9)).border(1.dp, Fpc.Line, shape).padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.size(width = 48.dp, height = 52.dp).clip(RoundedCornerShape(12.dp)).background(Fpc.Soft), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Text(u.day, style = Fpc.Big, color = Fpc.Ink)
            Text(u.month, style = Fpc.Tag, color = Fpc.Text2)
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(u.name, style = Fpc.Strong, color = Fpc.Ink)
            Text(u.where, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
        }
    }
}

@Composable
private fun ActivateSheet(c: CampaignMiniUi, chosen: String?, onAction: (HomeAction) -> Unit) {
    FpcSheet({ onAction(HomeAction.OnCloseSheet) }, "Activar campaña", listOf(c.name, c.where).filter { it.isNotBlank() }.joinToString(" · ")) {
        Column(Modifier.verticalScroll(rememberScrollState()).weight(1f, fill = false), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (c.today.isEmpty()) {
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Fpc.Soft).padding(16.dp)) {
                    Text("No hay actividades hoy", style = Fpc.SmallStrong, color = Fpc.Ink)
                    Text(c.nextDate?.let { "La próxima es el $it. Ese día podrás activarla." } ?: "No hay actividades próximas.", style = Fpc.Small, color = Fpc.Ink)
                }
            } else {
                Text("¿Dónde registras hoy?", style = Fpc.Strong, color = Fpc.Ink)
                c.today.forEach { a -> ChoiceRow(a.label, chosen == a.id, { onAction(HomeAction.OnChoose(a.id)) }, detail = a.detail) }
            }
            if (c.includes.isNotEmpty()) {
                Text("Se registra", style = Fpc.Strong, color = Fpc.Ink, modifier = Modifier.padding(top = 6.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    c.includes.forEach { Text(it, style = Fpc.MetaStrong, color = Fpc.Ink, modifier = Modifier.clip(CircleShape).background(Fpc.Soft).padding(horizontal = 10.dp, vertical = 5.dp)) }
                }
            }
            if (c.today.isNotEmpty()) {
                Row(Modifier.padding(top = 4.dp)) {
                    Icon(FpcIcons.Info, null, tint = Fpc.Text2, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Queda activa todo el día en este teléfono, también sin señal. Puedes cambiarla desde Inicio.", style = Fpc.Meta, color = Fpc.Text2)
                }
            }
        }
        Column(Modifier.padding(top = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (c.today.isNotEmpty()) {
                PillButton("Activar y registrar", { onAction(HomeAction.OnActivateAndRegister) }, Modifier.fillMaxWidth(), style = PillStyle.Primary, enabled = chosen != null)
                PillButton("Solo activar", { onAction(HomeAction.OnActivateOnly) }, Modifier.fillMaxWidth(), enabled = chosen != null)
            } else {
                PillButton("Entendido", { onAction(HomeAction.OnCloseSheet) }, Modifier.fillMaxWidth())
            }
        }
    }
}
