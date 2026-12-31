package pe.fpc.campanas.feature.auth.session

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import pe.fpc.campanas.core.designsystem.component.Callout
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcCard
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.component.IconBox
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.icon.FpcIcons

/** Recién ingresó: la sesión queda abierta en el teléfono hasta [until] o hasta cerrarla. */
@Composable
fun WelcomeScreen(
    firstName: String,
    email: String,
    role: String,
    /** «jueves 15 de enero»; `null` = sin fecha de cierre. */
    until: String?,
    onStart: () -> Unit,
) {
    Column(Modifier.fillMaxSize().background(Color.White).systemBarsPadding()) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Fpc.Page, vertical = 36.dp)) {
            IconBox(FpcIcons.Check, tint = Fpc.Green, background = Fpc.GreenSoft)
            Spacer(Modifier.height(22.dp))
            Text("Listo, $firstName", style = Fpc.Title, color = Fpc.Ink)
            Text("Ya puedes registrar participantes.", style = Fpc.Body, color = Fpc.Text2, modifier = Modifier.padding(top = 10.dp))
            FpcCard(Modifier.padding(top = 24.dp), padding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp, vertical = 4.dp)) {
                Fact("Cuenta", email, role, oneLine = true)
                Hairline()
                Fact("Sesión abierta hasta", until?.replaceFirstChar { it.uppercase() } ?: "Sin fecha de cierre", if (until != null) "Cuando termina tu acceso a la campaña" else "Tu cuenta tiene acceso permanente")
            }
            Callout(
                "No te pediremos ingresar otra vez en este teléfono ${if (until != null) "hasta esa fecha" else "mientras tu acceso siga activo"} o hasta que cierres sesión.",
                icon = FpcIcons.Lock,
                modifier = Modifier.padding(top = 16.dp),
            )
        }
        PillButton("Empezar", onStart, style = PillStyle.Primary, modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp))
    }
}

@Composable
private fun Fact(label: String, value: String, detail: String?, oneLine: Boolean = false) {
    Row(Modifier.fillMaxWidth().padding(vertical = 13.dp), verticalAlignment = Alignment.Top) {
        Text(label, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.width(118.dp))
        Column(Modifier.weight(1f)) {
            // Un correo largo no se parte en dos: se acorta por el medio («promo.pru…@fpc.org.pe»).
            if (oneLine) {
                Text(value, style = Fpc.SmallStrong, color = Fpc.Ink, maxLines = 1, overflow = TextOverflow.MiddleEllipsis)
            } else {
                Text(value, style = Fpc.SmallStrong, color = Fpc.Ink)
            }
            if (detail != null) Text(detail, style = Fpc.Caption, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
        }
    }
}

/** Su acceso terminó: puede volver a ingresar con un código nuevo; lo pendiente no se pierde. */
@Composable
fun AccessEndedScreen(endedOn: String?, pending: Int, onLoginAgain: () -> Unit) {
    Column(Modifier.fillMaxSize().background(Color.White).systemBarsPadding()) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Fpc.Page, vertical = 36.dp)) {
            IconBox(FpcIcons.Clock)
            Spacer(Modifier.height(22.dp))
            Text("Tu acceso terminó", style = Fpc.Title, color = Fpc.Ink)
            Text(
                "Tu acceso a la campaña terminó${endedOn?.let { " el $it" }.orEmpty()}. Para seguir, ingresa otra vez con el código que te dé tu coordinador.",
                style = Fpc.Body,
                color = Fpc.Text2,
                modifier = Modifier.padding(top = 10.dp),
            )
            if (pending > 0) {
                Callout(
                    "Tienes $pending ${if (pending == 1) "registro" else "registros"} por enviar. No se pierden: se suben apenas vuelvas a ingresar.",
                    icon = FpcIcons.Upload,
                    modifier = Modifier.padding(top = 18.dp),
                )
            }
        }
        PillButton("Ingresar de nuevo", onLoginAgain, style = PillStyle.Primary, modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp))
    }
}
