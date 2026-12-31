package pe.fpc.campanas.feature.campaigns.list

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.EmptyBlock
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.icon.FpcIcons

/** Campañas (pantallas 28 a 30): en curso y próximas. Tocar una abre sus participantes. */
@Composable
fun CampaignsRoot(onOpen: (String) -> Unit, modifier: Modifier = Modifier, viewModel: CampaignsViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    CampaignsScreen(state, onOpen, modifier)
}

@Composable
fun CampaignsScreen(state: CampaignsState, onOpen: (String) -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxSize().background(Color.White).verticalScroll(rememberScrollState())) {
        Text("Campañas", style = Fpc.Display, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 28.dp))
        if (!state.loading && state.current.isEmpty() && state.upcoming.isEmpty()) {
            EmptyBlock(
                FpcIcons.Calendar,
                "No hay campañas publicadas para la app",
                "Cuando tu coordinador publique una, aparecerá aquí. Revisa desde Inicio con señal.",
            ) {}
            return@Column
        }
        if (state.current.isNotEmpty()) {
            Text("En curso", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 20.dp, bottom = 12.dp))
            Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                state.current.forEach { Card(it, onOpen) }
            }
        }
        if (state.upcoming.isNotEmpty()) {
            Text("Próximas", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 24.dp, bottom = 12.dp))
            Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                state.upcoming.forEach { Card(it, onOpen) }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun Card(c: CampaignCardUi, onOpen: (String) -> Unit) {
    val shape = RoundedCornerShape(Fpc.CardRadius)
    Column(Modifier.fillMaxWidth().clip(shape).border(1.dp, Fpc.Line, shape).clickable { onOpen(c.id) }.padding(18.dp)) {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f)) {
                Text(c.name, style = Fpc.Strong, color = Fpc.Ink)
                Text(listOf(c.type, c.region).filter { it.isNotBlank() }.joinToString(" · "), style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
            }
            Icon(FpcIcons.Forward, null, tint = Fpc.Text3, modifier = Modifier.size(20.dp))
        }
        Row(Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).clip(CircleShape).background(if (c.todayActivity != null) Fpc.Red else Fpc.LineStrong))
            Spacer(Modifier.width(8.dp))
            Text(c.todayActivity?.let { "Hoy: $it" } ?: c.dates.ifBlank { "Sin actividad hoy" }, style = Fpc.Meta, color = Fpc.Ink)
        }
        Text(
            "${c.participants} ${if (c.participants == 1) "participante" else "participantes"} · ${c.mine} ${if (c.mine == 1) "tuyo" else "tuyos"}",
            style = Fpc.Meta,
            color = Fpc.Text2,
            modifier = Modifier.padding(top = 6.dp),
        )
    }
}
