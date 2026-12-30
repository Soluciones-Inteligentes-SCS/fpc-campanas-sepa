package pe.fpc.campanas.feature.campaigns.more

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcCard
import pe.fpc.campanas.core.designsystem.component.FpcSheet
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.component.Initials
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.model.UserRole
import pe.fpc.campanas.feature.campaigns.sync.AccountViewModel
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Más (pantallas 47 y 48): perfil, sesión y cerrar sesión. */
@Composable
fun MoreRoot(modifier: Modifier = Modifier, viewModel: AccountViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val user = state.user
    val pending = state.status.pending + state.status.problems
    Column(modifier.fillMaxSize().background(Color.White).verticalScroll(rememberScrollState())) {
        Text("Más", style = Fpc.Display, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 28.dp))
        Row(Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 20.dp), verticalAlignment = Alignment.CenterVertically) {
            Initials(user?.name.orEmpty(), size = 56.dp)
            Spacer(Modifier.width(14.dp))
            Column {
                Text(user?.name.orEmpty(), style = Fpc.Heading, color = Fpc.Ink)
                Text(user?.email.orEmpty(), style = Fpc.Meta, color = Fpc.Text2)
                user?.role?.let { Text(it.label(), style = Fpc.Caption, color = Fpc.Text3, modifier = Modifier.padding(top = 2.dp)) }
            }
        }
        Text("Sesión", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 26.dp, bottom = 10.dp))
        FpcCard(Modifier.padding(horizontal = 20.dp), padding = PaddingValues(horizontal = 16.dp, vertical = 4.dp)) {
            Line("Abierta hasta", state.accessUntil?.let(::formatInstant) ?: "Hasta que cierres sesión")
            Hairline()
            Line("Por enviar", if (pending == 0) "Nada, todo enviado" else "$pending ${if (pending == 1) "registro" else "registros"}")
            Hairline()
            Line("Espacio libre", formatSpace(state.freeMb))
        }
        Text(
            if (state.accessUntil != null) {
                "No te pediremos ingresar otra vez en este teléfono hasta esa fecha o hasta que cierres sesión."
            } else {
                "No te pediremos ingresar otra vez en este teléfono hasta que cierres sesión."
            },
            style = Fpc.Meta,
            color = Fpc.Text2,
            modifier = Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 12.dp),
        )
        PillButton(
            "Cerrar sesión",
            { viewModel.askLogout(true) },
            Modifier.padding(start = 20.dp, end = 20.dp, top = 28.dp).fillMaxWidth(),
            leading = FpcIcons.Logout,
        )
        Spacer(Modifier.height(24.dp))
    }
    if (state.confirmLogout) {
        FpcSheet(
            { viewModel.askLogout(false) },
            "¿Cerrar sesión?",
            if (pending > 0) "Tienes $pending ${if (pending == 1) "registro" else "registros"} por enviar. No se pierden: se enviarán cuando vuelvas a ingresar con señal."
            else "Para volver a entrar necesitarás tu correo, contraseña y el código de la campaña.",
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                PillButton("Cerrar sesión", { viewModel.logout() }, Modifier.fillMaxWidth(), style = PillStyle.Primary)
                PillButton("Cancelar", { viewModel.askLogout(false) }, Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun Line(label: String, value: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = Fpc.Small, color = Fpc.Text2, modifier = Modifier.weight(1f))
        Text(value, style = Fpc.SmallStrong, color = Fpc.Ink)
    }
}

private fun UserRole.label() = when (this) {
    UserRole.PROMOTER -> "Promotor"
    UserRole.COORDINATOR -> "Coordinador"
    UserRole.ADMINISTRATOR -> "Administrador"
}

internal fun formatInstant(instant: kotlin.time.Instant): String =
    java.time.Instant.ofEpochMilli(instant.toEpochMilliseconds()).atZone(java.time.ZoneId.systemDefault())
        .format(DateTimeFormatter.ofPattern("d 'de' MMMM, H:mm", Locale.forLanguageTag("es-PE")))

/** 105708 MB se lee mejor como «103 GB»; por debajo de 1 GB se deja en MB. */
private fun formatSpace(mb: Long): String =
    if (mb >= 1024) "${mb / 1024} GB" else "$mb MB"
