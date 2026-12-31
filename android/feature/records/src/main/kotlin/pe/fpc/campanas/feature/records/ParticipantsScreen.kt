package pe.fpc.campanas.feature.records

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.FpcMotion
import pe.fpc.campanas.core.designsystem.component.BackCircle
import pe.fpc.campanas.core.designsystem.component.ChoiceRow
import pe.fpc.campanas.core.designsystem.component.EmptyBlock
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcSheet
import pe.fpc.campanas.core.designsystem.component.FpcTag
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.component.Initials
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.component.TagTone
import pe.fpc.campanas.core.designsystem.component.UnderlineLink
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.ui.ObserveAsEvents

/**
 * Participantes. Sin [campaignId], es la pestaña con todo el padrón; con [campaignId], la lista
 * de una campaña (se entra desde Campañas, con botón atrás).
 */
@Composable
fun ParticipantsRoot(
    onOpenRecord: (String) -> Unit,
    onRegister: (activityId: String, type: String?, document: String?) -> Unit,
    modifier: Modifier = Modifier,
    campaignId: String? = null,
    onBack: (() -> Unit)? = null,
) {
    val viewModel: ParticipantsViewModel = koinViewModel(key = "participants-${campaignId ?: "all"}") { parametersOf(campaignId) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is ParticipantsEvent.Open -> onOpenRecord(event.recordId)
            is ParticipantsEvent.Register -> onRegister(event.activityId, event.documentType, event.document)
        }
    }
    ParticipantsScreen(state, viewModel.query, viewModel::onAction, modifier, onBack)
}

@Composable
fun ParticipantsScreen(
    state: ParticipantsState,
    query: TextFieldState,
    onAction: (ParticipantsAction) -> Unit,
    modifier: Modifier = Modifier,
    onBack: (() -> Unit)? = null,
) {
    val fixed = state.fixedCampaign
    val reduced = CampanasTheme.reducedMotion
    Column(modifier.fillMaxSize().background(Color.White)) {
        if (onBack != null) Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle(onBack) }
        Column(Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = if (onBack != null) 12.dp else 28.dp)) {
            Text(fixed?.name ?: "Participantes", style = if (fixed != null) Fpc.Title else Fpc.Display, color = Fpc.Ink)
            if (fixed != null) Text("${state.total} ${if (state.total == 1) "participante" else "participantes"}", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 6.dp))
        }
        if (fixed != null && state.total == 0 && !state.loading) {
            EmptyBlock(
                FpcIcons.People,
                "Todavía no hay nadie registrado",
                "Cuando registres a la primera persona de esta campaña, aparecerá aquí.",
            ) {
                if (state.canRegister) PillButton("Registrar al primer participante", { onAction(ParticipantsAction.OnRegister) }, Modifier.fillMaxWidth(), style = PillStyle.Primary)
            }
            return@Column
        }
        SearchBox(query)
        Row(
            Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            FilterKind.entries.filter { !(fixed != null && it == FilterKind.CAMPAIGN) }.forEach { kind ->
                FilterButton(kind, state) { onAction(ParticipantsAction.OnOpenFilter(kind)) }
            }
        }
        val anyFilter = FilterKind.entries.any { state.filters.isSet(it) }
        Row(Modifier.fillMaxWidth().padding(start = Fpc.Page, end = Fpc.Page, top = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(
                if (anyFilter || state.query.isNotBlank()) "${state.items.size} ${if (state.items.size == 1) "participante" else "participantes"}"
                else if (fixed == null) "${state.total} ${if (state.total == 1) "participante" else "participantes"} en ${state.campaignCount} ${if (state.campaignCount == 1) "campaña" else "campañas"}"
                else "Todos",
                style = Fpc.Meta,
                color = Fpc.Text2,
                modifier = Modifier.weight(1f),
            )
            if (anyFilter) UnderlineLink("Limpiar filtros", { onAction(ParticipantsAction.OnClearAll) })
        }
        when {
            state.items.isEmpty() && state.notFoundDocument != null -> EmptyBlock(
                FpcIcons.Id,
                "No hay nadie con documento ${state.notFoundDocument}",
                "Revisa el número. Si es correcto, puedes registrarla ahora.",
            ) {
                if (state.canRegister) PillButton("Registrar a esta persona", { onAction(ParticipantsAction.OnRegisterNotFound) }, Modifier.fillMaxWidth(), style = PillStyle.Primary)
            }
            state.items.isEmpty() && anyFilter -> EmptyBlock(
                FpcIcons.Filter,
                "Nadie coincide con estos filtros",
                "Prueba quitando alguno. Los participantes de otras campañas o fechas siguen ahí.",
            ) { PillButton("Limpiar filtros", { onAction(ParticipantsAction.OnClearAll) }, Modifier.fillMaxWidth()) }
            state.items.isEmpty() && state.query.isNotBlank() -> EmptyBlock(
                FpcIcons.Search,
                "Nadie se llama «${state.query.trim()}»",
                "Prueba con otro nombre o busca por su documento.",
            ) { PillButton("Borrar búsqueda", { query.clearText() }, Modifier.fillMaxWidth()) }
            state.items.isEmpty() && !state.loading -> EmptyBlock(
                FpcIcons.People,
                "Todavía no hay participantes",
                "Activa una campaña en Inicio y registra a la primera persona.",
            ) {}
            else -> LazyColumn(Modifier.weight(1f).padding(horizontal = 20.dp)) {
                items(state.items, key = { it.id }) { p ->
                    // Al filtrar o buscar, las filas entran y salen con un fundido y las demás se
                    // acomodan a su nuevo lugar («List row enter and exit» de transitions.dev).
                    Column(
                        if (reduced) {
                            Modifier
                        } else {
                            Modifier.animateItem(
                                fadeInSpec = tween(FpcMotion.ROW_ENTER, easing = FpcMotion.Ease),
                                placementSpec = tween(FpcMotion.ROW_ENTER, easing = FpcMotion.Ease),
                                fadeOutSpec = tween(FpcMotion.ROW_EXIT, easing = FpcMotion.Ease),
                            )
                        },
                    ) {
                        PersonRow(p) { onAction(ParticipantsAction.OnOpen(p.id)) }
                        Hairline()
                    }
                }
                item { Spacer(Modifier.height(20.dp)) }
            }
        }
        if (fixed != null && state.canRegister && state.items.isNotEmpty()) {
            Box(Modifier.fillMaxWidth().background(Color.White)) {
                Hairline()
                PillButton("Registrar participante", { onAction(ParticipantsAction.OnRegister) }, Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 14.dp, bottom = 16.dp), style = PillStyle.Primary, leading = FpcIcons.User)
            }
        }
    }
    state.sheet?.let { FilterSheet(it, state, onAction) }
}

@Composable
private fun SearchBox(query: TextFieldState) {
    var focused by remember { mutableStateOf(false) }
    Row(
        Modifier
            .padding(start = 20.dp, end = 20.dp, top = 14.dp)
            .fillMaxWidth()
            .height(48.dp)
            .clip(CircleShape)
            .background(if (focused) Color.White else Fpc.Soft)
            .then(if (focused) Modifier.border(2.dp, Fpc.Ink, CircleShape) else Modifier)
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(FpcIcons.Search, null, tint = Fpc.Text2, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(10.dp))
        val style = TextStyle(fontFamily = Fpc.Body.fontFamily, fontSize = 16.sp, color = Fpc.Ink)
        BasicTextField(
            state = query,
            modifier = Modifier.weight(1f).onFocusChanged { focused = it.isFocused },
            textStyle = style,
            cursorBrush = SolidColor(Fpc.Red),
            lineLimits = TextFieldLineLimits.SingleLine,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            decorator = { inner ->
                Box {
                    if (query.text.isEmpty()) Text("Busca por documento o nombre", style = style, color = Fpc.Text3)
                    inner()
                }
            },
        )
        if (query.text.isNotEmpty()) {
            Icon(FpcIcons.Close, "Borrar búsqueda", tint = Fpc.Text2, modifier = Modifier.size(20.dp).clickable { query.clearText() })
        }
    }
}

private fun FilterKind.title() = when (this) {
    FilterKind.CAMPAIGN -> "Campaña"
    FilterKind.STATUS -> "Estado"
    FilterKind.DATE -> "Fecha de registro"
    FilterKind.BY -> "Registrado por"
}

@Composable
private fun FilterButton(kind: FilterKind, state: ParticipantsState, onClick: () -> Unit) {
    val f = state.filters
    val set = f.isSet(kind)
    val label = when (kind) {
        FilterKind.CAMPAIGN -> state.campaigns.firstOrNull { it.id == f.campaignId }?.name?.let { if (it.length > 18) it.take(17) + "…" else it } ?: "Campaña"
        FilterKind.STATUS -> "Estado"
        FilterKind.DATE -> if (set) f.date.label else "Fecha"
        FilterKind.BY -> if (set) f.by.label else "Registrado por"
    }
    Row(
        Modifier
            .height(38.dp)
            .clip(CircleShape)
            .background(if (set) Fpc.Ink else Color.White)
            .border(1.dp, if (set) Fpc.Ink else Fpc.Line, CircleShape)
            .clickable(onClick = onClick)
            .padding(start = 14.dp, end = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(label, style = Fpc.MetaStrong, color = if (set) Color.White else Fpc.Ink)
        if (kind == FilterKind.STATUS && set) {
            Spacer(Modifier.width(6.dp))
            Box(Modifier.size(18.dp).clip(CircleShape).background(Color.White), contentAlignment = Alignment.Center) {
                Text("${f.status.size}", style = Fpc.Tag.copy(fontSize = 11.sp), color = Fpc.Ink)
            }
        }
        Spacer(Modifier.width(4.dp))
        Icon(FpcIcons.ChevronDown, null, tint = if (set) Color.White else Fpc.Ink, modifier = Modifier.size(16.dp))
    }
}

@Composable
private fun FilterSheet(kind: FilterKind, state: ParticipantsState, onAction: (ParticipantsAction) -> Unit) {
    val d = state.draft
    val counts = state.optionCounts
    FpcSheet({ onAction(ParticipantsAction.OnCloseSheet) }, kind.title()) {
        Column(Modifier.verticalScroll(rememberScrollState()).weight(1f, fill = false)) {
            when (kind) {
                FilterKind.CAMPAIGN -> {
                    Option("Todas las campañas", d.campaignId == null, counts[""]) { onAction(ParticipantsAction.OnDraftCampaign(null)) }
                    state.campaigns.forEach { c -> Option(c.name, d.campaignId == c.id, counts[c.id.orEmpty()]) { onAction(ParticipantsAction.OnDraftCampaign(c.id)) } }
                }
                FilterKind.STATUS -> StatusFilter.entries.forEach { s ->
                    Option(s.label, s in d.status, counts[s.name], multiple = true) { onAction(ParticipantsAction.OnDraftStatus(s)) }
                }
                FilterKind.DATE -> DateFilter.entries.forEach { o -> Option(o.label, d.date == o, counts[o.name]) { onAction(ParticipantsAction.OnDraftDate(o)) } }
                FilterKind.BY -> ByFilter.entries.forEach { o -> Option(o.label, d.by == o, counts[o.name]) { onAction(ParticipantsAction.OnDraftBy(o)) } }
            }
        }
        Hairline(Modifier.padding(top = 8.dp))
        Row(Modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            UnderlineLink("Limpiar", { onAction(ParticipantsAction.OnResetDraft) }, enabled = d.isSet(kind))
            Spacer(Modifier.width(14.dp))
            PillButton(
                "Mostrar ${state.draftCount} ${if (state.draftCount == 1) "participante" else "participantes"}",
                { onAction(ParticipantsAction.OnApply) },
                Modifier.weight(1f),
                style = PillStyle.Primary,
            )
        }
    }
}

@Composable
private fun Option(label: String, selected: Boolean, count: Int?, multiple: Boolean = false, onClick: () -> Unit) {
    Column {
        ChoiceRow(
            label,
            selected,
            onClick,
            multiple = multiple,
            trailing = count?.toString(),
            shape = androidx.compose.foundation.shape.RoundedCornerShape(0.dp),
            bordered = false,
        )
    }
}

@Composable
private fun PersonRow(p: ParticipantUi, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(vertical = 14.dp, horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Initials(p.name)
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(p.name, style = Fpc.Strong, color = Fpc.Ink)
            Text(p.meta, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
            if (p.detail.isNotBlank()) Text(p.detail, style = Fpc.Caption, color = Fpc.Text3, modifier = Modifier.padding(top = 2.dp))
            val tags = p.tags.filter { it != StatusFilter.MISSING } + listOfNotNull(StatusFilter.MISSING.takeIf { it in p.tags && !p.missingPhone })
            if (tags.isNotEmpty() || p.missingPhone) {
                FlowRow(Modifier.padding(top = 7.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    tags.forEach { t ->
                        FpcTag(
                            t.label.replace("Con hallazgo", "Hallazgo"),
                            tone = when (t) {
                                StatusFilter.UNSENT -> TagTone.Amber
                                StatusFilter.FINDING -> TagTone.Red
                                StatusFilter.REFUSED -> TagTone.Outline
                                else -> TagTone.Neutral
                            },
                        )
                    }
                    if (p.missingPhone) FpcTag("Le falta contacto")
                }
            }
        }
        Icon(FpcIcons.Forward, null, tint = Fpc.Text3, modifier = Modifier.size(20.dp))
    }
}

@Suppress("unused")
private val Unused = TextDecoration.None
