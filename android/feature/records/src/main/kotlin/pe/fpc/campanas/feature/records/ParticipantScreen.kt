package pe.fpc.campanas.feature.records

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.BackCircle
import pe.fpc.campanas.core.designsystem.component.Callout
import pe.fpc.campanas.core.designsystem.component.EmptyBlock
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcCard
import pe.fpc.campanas.core.designsystem.component.FpcTag
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.component.Initials
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.TagTone
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.Insurance
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.Sex
import pe.fpc.campanas.core.model.contactByHealthCenter
import pe.fpc.campanas.core.model.isValidPhone
import pe.fpc.campanas.core.ui.ObserveAsEvents

/** Dónde ir desde la ficha. */
interface ParticipantNavigation {
    fun back()
    /** Resumen de los datos de la persona (registro en modo edición). */
    fun person(recordId: String)
    fun section(recordId: String, section: RecordSection, showResult: Boolean = false, restart: Boolean = false)
    fun open(recordId: String)
    fun register(activityId: String, type: String, document: String)
}

/** Ficha del participante (pantalla 21): resumen corto y acceso a cada parte. */
@Composable
fun ParticipantRoot(
    recordId: String,
    nav: ParticipantNavigation,
    groupTestSheet: @Composable (recordId: String, onDismiss: () -> Unit) -> Unit,
) {
    val viewModel: ParticipantViewModel = koinViewModel(key = recordId) { parametersOf(recordId) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is ParticipantDetailEvent.Edit -> nav.section(event.recordId, event.section)
            is ParticipantDetailEvent.Open -> nav.open(event.recordId)
            is ParticipantDetailEvent.Register -> nav.register(event.activityId, event.documentType, event.document)
        }
    }
    var groupSheet by rememberSaveable { mutableStateOf(false) }
    ParticipantScreen(state, nav, viewModel::onAction, onGroupTest = { groupSheet = true })
    if (groupSheet) groupTestSheet(recordId) { groupSheet = false }
}

@Composable
fun ParticipantScreen(
    state: ParticipantDetailState,
    nav: ParticipantNavigation,
    onAction: (ParticipantDetailAction) -> Unit,
    onGroupTest: () -> Unit,
) {
    val record = state.record
    Column(Modifier.fillMaxSize().background(Fpc.Warm).systemBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            BackCircle({ nav.back() })
            Spacer(Modifier.weight(1f))
            if (record != null) {
                val pending = record.hasLocalChanges
                Row(
                    Modifier.clip(CircleShape).background(Color.White).padding(horizontal = 12.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.size(8.dp).clip(CircleShape).background(if (pending) Fpc.Amber else Fpc.Green))
                    Spacer(Modifier.width(6.dp))
                    Text(if (pending) "Por enviar" else "Enviada", style = Fpc.MetaStrong, color = Fpc.Text2)
                }
            }
        }
        if (record == null) {
            if (!state.loading) EmptyBlock(FpcIcons.User, "No encontramos esta ficha", "Puede que se haya borrado del teléfono.") {}
            return@Column
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            // Identidad
            Row(Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                Initials(record.fullName, size = 56.dp, background = Color.White)
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(record.fullName.ifBlank { "Sin nombre" }, style = Fpc.Heading, color = Fpc.Ink)
                    Text(
                        listOfNotNull(
                            record.sex?.let { if (it == Sex.FEMALE) "Mujer" else "Hombre" },
                            record.age?.let { "$it años" },
                            record.documentLabel ?: "Sin documento",
                        ).joinToString(" · "),
                        style = Fpc.Meta,
                        color = Fpc.Text2,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
            }
            Text(
                listOfNotNull(record.registeredByName?.let { "Registrada por $it" }, state.campaignName.ifBlank { null }, state.activityLabel.ifBlank { null }).joinToString(" · "),
                style = Fpc.Caption,
                color = Fpc.Text2,
                modifier = Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 10.dp),
            )
            val missing = state.missing.filter { it in Visible }
            if (missing.isNotEmpty()) {
                Row(Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Le falta", style = Fpc.MetaStrong, color = Fpc.Ink)
                    Spacer(Modifier.width(10.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        missing.forEach { FpcTag(it.label(), Modifier.clickable { onAction(ParticipantDetailAction.OnMissing(it)) }, tone = TagTone.Amber) }
                    }
                }
            }
            state.conflict?.let { conflict ->
                FpcCard(Modifier.padding(start = 20.dp, end = 20.dp, top = 16.dp), background = Fpc.AmberSoft, border = Fpc.AmberSoft) {
                    Text("Otra persona cambió lo mismo", style = Fpc.Strong, color = Fpc.AmberText)
                    Text("${conflict.byName ?: "Alguien"} guardó: ${conflict.serverSummary}", style = Fpc.Meta, color = Fpc.AmberText, modifier = Modifier.padding(top = 4.dp, bottom = 10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        PillButton("Dejar lo mío", { onAction(ParticipantDetailAction.OnResolve(true)) }, Modifier.weight(1f), height = 42.dp)
                        PillButton("Usar lo suyo", { onAction(ParticipantDetailAction.OnResolve(false)) }, Modifier.weight(1f), height = 42.dp)
                    }
                }
            }
            if (record.syncError != null && state.conflict == null) {
                Callout(
                    syncProblem(record.syncError.orEmpty()),
                    Modifier.padding(start = 20.dp, end = 20.dp, top = 16.dp).clickable { onAction(ParticipantDetailAction.OnRetry) },
                    icon = FpcIcons.Alert,
                    background = Fpc.RedSoft,
                    color = Fpc.RedText,
                )
            }

            // Datos
            Group("Datos") {
                val contact = when {
                    isValidPhone(record.phone) -> "Celular propio"
                    record.contactByHealthCenter -> "Contacto por ${record.extraContactName ?: "el centro de salud"}"
                    !record.extraContactName.isNullOrBlank() -> "Contacto por ${record.extraContactRelation?.lowercase()?.let { "$it " }.orEmpty()}${record.extraContactName.orEmpty().substringBefore(' ')}"
                    else -> "Sin contacto"
                }
                ActionRow(
                    icon = FpcIcons.Id,
                    title = "Ficha de registro",
                    detail = listOfNotNull(record.documentLabel?.substringBefore(' ') ?: "Sin documento", record.insurance?.let { "Seguro ${it.label()}" }, contact).joinToString(" · "),
                    action = "Ver ficha",
                ) { nav.person(record.id) }
            }

            // Atención de hoy
            Group("Atención de hoy") {
                val rows = mutableListOf<@Composable () -> Unit>()
                if (RecordSection.CONSENT in state.sections) rows += {
                    ActionRow(
                        FpcIcons.Pen,
                        "Consentimiento",
                        when (record.consent.status) {
                            ConsentStatus.SIGNED -> "Firmado${record.consent.signerName?.let { " por $it" }.orEmpty()}"
                            ConsentStatus.REFUSED -> "No aceptó participar"
                            ConsentStatus.PENDING -> "Falta que firme"
                        },
                        if (record.consent.status == ConsentStatus.PENDING) "Firmar" else "Ver",
                    ) { nav.section(record.id, RecordSection.CONSENT) }
                }
                if (RecordSection.EXAMS in state.sections) rows += {
                    val pending = record.pendingResults.size
                    ActionRow(
                        FpcIcons.Flask,
                        "Pruebas de tamizaje",
                        when {
                            record.examsTaken.isEmpty() && record.testTaken == false -> "No se tomó ninguna"
                            record.examsTaken.isEmpty() -> "Sin registrar"
                            pending > 0 -> "${record.examsTaken.size} tomadas · $pending ${if (pending == 1) "pendiente" else "pendientes"}"
                            record.hasFinding -> "Con hallazgo"
                            else -> "${record.examsTaken.size} con resultado"
                        },
                        if (record.examsTaken.isEmpty()) "Registrar" else "Ver",
                    ) { nav.section(record.id, RecordSection.EXAMS) }
                }
                if (RecordSection.SURVEY in state.sections) rows += {
                    val answered = record.surveyAnswers.isNotEmpty()
                    val score = state.surveyScore
                    ActionRow(
                        FpcIcons.Survey,
                        "Encuesta",
                        when {
                            !answered -> "${state.surveyTotal} preguntas"
                            score != null -> "Nota ${score.first} / ${score.second}"
                            else -> "Respondida"
                        },
                        if (answered) "Repetir" else "Responder",
                        onAction = { nav.section(record.id, RecordSection.SURVEY, restart = answered) },
                    ) { nav.section(record.id, RecordSection.SURVEY, showResult = answered) }
                }
                rows += {
                    val has = !record.observationText.isNullOrBlank() || record.audio != null
                    ActionRow(
                        FpcIcons.Note,
                        "Observación",
                        when {
                            !record.observationText.isNullOrBlank() -> record.observationText!!.take(60)
                            record.audio != null -> "Nota de voz"
                            else -> "Opcional"
                        },
                        if (has) "Ver" else "Agregar",
                    ) { nav.section(record.id, RecordSection.OBSERVATION) }
                }
                rows.forEachIndexed { i, row ->
                    row()
                    if (i < rows.size - 1) Hairline(Modifier.padding(start = 52.dp))
                }
            }

            // Test grupal
            if (RecordSection.GROUP_TEST in state.sections) {
                val max = state.groupTestMax ?: 20
                val pre = record.groupTest?.pre
                val post = record.groupTest?.post
                Text("Test grupal de la charla", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 24.dp, bottom = 10.dp))
                FpcCard(Modifier.padding(horizontal = 20.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Score("Antes", pre, max, Modifier.weight(1f))
                        Score("Después", post, max, Modifier.weight(1f))
                    }
                    Text(
                        when {
                            pre == null && post == null -> "Pendiente"
                            pre == null || post == null -> "Falta un puntaje"
                            post > pre -> "Subió ${post - pre} ${if (post - pre == 1) "punto" else "puntos"} después de la charla"
                            post < pre -> "Bajó ${pre - post} ${if (pre - post == 1) "punto" else "puntos"} después de la charla"
                            else -> "Mismo puntaje antes y después"
                        },
                        style = Fpc.Meta,
                        color = Fpc.Text2,
                        modifier = Modifier.padding(top = 12.dp, bottom = 12.dp),
                    )
                    PillButton(if (pre == null && post == null) "Ingresar puntajes" else "Editar puntajes", onGroupTest, Modifier.fillMaxWidth(), height = 46.dp)
                }
            }

            // Otras actividades de la misma persona
            if (state.others.isNotEmpty() || state.registerHere != null) {
                Group("También en") {
                    state.others.forEachIndexed { i, o ->
                        ActionRow(FpcIcons.Calendar, o.label, null, "Abrir") { onAction(ParticipantDetailAction.OnOpen(o.recordId)) }
                        if (i < state.others.size - 1) Hairline(Modifier.padding(start = 52.dp))
                    }
                    if (state.registerHere != null) {
                        ActionRow(FpcIcons.User, "Registrarla en la actividad de hoy", null, "Registrar") { onAction(ParticipantDetailAction.OnRegisterHere) }
                    }
                }
            }
            Spacer(Modifier.height(28.dp))
        }
    }
}

private val Visible = setOf(
    MissingItem.DOCUMENT, MissingItem.PHONE, MissingItem.INSURANCE, MissingItem.COMPANION, MissingItem.CONSENT,
    MissingItem.RESULTS, MissingItem.SURVEY, MissingItem.SEX, MissingItem.AGE,
)

private fun MissingItem.label() = when (this) {
    MissingItem.DOCUMENT -> "Documento"
    MissingItem.NAME -> "Nombre"
    MissingItem.SEX -> "Sexo"
    MissingItem.AGE -> "Edad"
    MissingItem.PHONE -> "Contacto"
    MissingItem.INSURANCE -> "Seguro"
    MissingItem.COMPANION -> "Acompañante"
    MissingItem.CONSENT -> "Consentimiento"
    MissingItem.RESULTS -> "Resultados de pruebas"
    MissingItem.SURVEY -> "Encuesta"
}

private fun Insurance.label() = when (this) {
    Insurance.SIS -> "SIS"
    Insurance.ESSALUD -> "EsSalud"
    Insurance.OTHER -> "otro"
}

@Composable
private fun Group(title: String, content: @Composable () -> Unit) {
    Text(title, style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = Fpc.Page, top = 24.dp, bottom = 10.dp))
    FpcCard(Modifier.padding(horizontal = 20.dp), padding = PaddingValues(horizontal = 16.dp, vertical = 2.dp)) { content() }
}

@Composable
private fun ActionRow(
    icon: ImageVector,
    title: String,
    detail: String?,
    action: String,
    onAction: (() -> Unit)? = null,
    onClick: () -> Unit,
) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(36.dp).clip(RoundedCornerShape(10.dp)).background(Fpc.Soft), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = Fpc.Ink, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = Fpc.BodyMedium, color = Fpc.Ink)
            if (detail != null) Text(detail, style = Fpc.Meta, color = Fpc.Text2, maxLines = 2, modifier = Modifier.padding(top = 2.dp))
        }
        Text(
            action,
            style = Fpc.SmallStrong.copy(textDecoration = TextDecoration.Underline),
            color = Fpc.Ink,
            modifier = Modifier.padding(start = 10.dp).clip(RoundedCornerShape(6.dp)).clickable(onClick = onAction ?: onClick).padding(6.dp),
        )
    }
}

@Composable
private fun Score(label: String, value: Int?, max: Int, modifier: Modifier) {
    Column(modifier.clip(RoundedCornerShape(14.dp)).background(Fpc.Soft).padding(14.dp)) {
        Text(label, style = Fpc.Caption, color = Fpc.Text2)
        Row(verticalAlignment = Alignment.Bottom, modifier = Modifier.padding(top = 4.dp)) {
            Text(value?.toString() ?: "—", style = Fpc.Heading, color = Fpc.Ink)
            Text(" / $max", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(bottom = 3.dp))
        }
    }
}

@Suppress("unused")
private fun Modifier.outline() = border(1.dp, Fpc.Line, RoundedCornerShape(Fpc.CardRadius))

/** El motivo del rechazo en palabras del promotor, no el código del servidor. */
private fun syncProblem(code: String): String = when (code) {
    "DUPLICATE_DOCUMENT" -> "No se pudo enviar: ya hay otra ficha con este documento en la campaña. Revisa el número y toca aquí para reintentar."
    "RECORD_NOT_FOUND" -> "El servidor no tiene esta ficha. Toca aquí para enviarla de nuevo completa."
    "ACCESS_CLOSED", "ACCESS_EXPIRED" -> "No se pudo enviar: el acceso a la campaña terminó. Pide a tu coordinador que lo amplíe."
    else -> "El servidor rechazó la ficha. Corrige lo que falte y toca aquí para reintentar."
}
