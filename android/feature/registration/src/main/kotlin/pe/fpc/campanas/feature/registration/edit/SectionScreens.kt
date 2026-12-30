package pe.fpc.campanas.feature.registration.edit

import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.BackCircle
import pe.fpc.campanas.core.designsystem.component.Callout
import pe.fpc.campanas.core.designsystem.component.CampanasSwitch
import pe.fpc.campanas.core.designsystem.component.ChoiceRow
import pe.fpc.campanas.core.designsystem.component.EmptyBlock
import pe.fpc.campanas.core.designsystem.component.FieldErrorText
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcCard
import pe.fpc.campanas.core.designsystem.component.FpcSheet
import pe.fpc.campanas.core.designsystem.component.FpcTag
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.component.SelectPill
import pe.fpc.campanas.core.designsystem.component.SignaturePad
import pe.fpc.campanas.core.designsystem.component.TagTone
import pe.fpc.campanas.core.designsystem.component.UnderlineLink
import pe.fpc.campanas.core.designsystem.component.rememberSignaturePadState
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.QuestionType
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.ScreeningResult
import pe.fpc.campanas.core.model.isFinding
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.feature.registration.form.FormAction
import pe.fpc.campanas.feature.registration.form.RecordForm

@Composable
fun SectionEditRoot(args: SectionEditArgs, onClose: () -> Unit, onSaved: () -> Unit, onOpenConsent: () -> Unit) {
    val viewModel: SectionEditViewModel = koinViewModel(key = "${args.recordId}-${args.section}-${args.showResult}-${args.restart}") { parametersOf(args) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    val mic = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        viewModel.onAction(SectionEditAction.OnPermissionResult(it))
    }
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            SectionEditEvent.Close -> onClose()
            SectionEditEvent.Saved -> onSaved()
            SectionEditEvent.RequestMicPermission -> mic.launch(Manifest.permission.RECORD_AUDIO)
        }
    }
    val onAction = viewModel::onAction
    BackHandler { onAction(SectionEditAction.OnCancel) }
    Column(Modifier.fillMaxSize().background(Color.White).systemBarsPadding().imePadding()) {
        when {
            state.loading -> Unit
            state.notFound -> {
                Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle(onClose) }
                EmptyBlock(FpcIcons.Note, "No encontramos esta ficha", "Puede que se haya borrado del teléfono.") {}
            }
            else -> when (args.section) {
                RecordSection.CONSENT -> ConsentContent(state, onAction)
                RecordSection.SURVEY -> SurveyContent(state, viewModel.form, onAction)
                RecordSection.EXAMS -> ExamsContent(state, viewModel.form, onAction, onOpenConsent)
                RecordSection.OBSERVATION -> ObservationContent(state, viewModel.form, onAction)
                else -> Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle(onClose) }
            }
        }
    }
    when (state.sheet) {
        EditSheet.DISCARD -> FpcSheet({ onAction(SectionEditAction.OnDismissSheet) }, "¿Salir sin guardar?", "Lo que cambiaste se perderá.") {
            SheetButtons("Salir sin guardar", { onAction(SectionEditAction.OnConfirmDiscard) }, "Seguir editando") { onAction(SectionEditAction.OnDismissSheet) }
        }
        EditSheet.REFUSE -> FpcSheet({ onAction(SectionEditAction.OnDismissSheet) }, "¿No acepta participar?", "Se registrará que no aceptó. No se harán pruebas ni la encuesta.") {
            SheetButtons("Sí, no acepta", { onAction(SectionEditAction.OnConfirmRefuse) }, "Volver") { onAction(SectionEditAction.OnDismissSheet) }
        }
        EditSheet.NO_TESTS -> FpcSheet({ onAction(SectionEditAction.OnDismissSheet) }, "¿No se tomó ninguna prueba?", "Se registrará que no se hizo pruebas. Puedes cambiarlo después desde su ficha.") {
            SheetButtons("Sí, ninguna", { onAction(SectionEditAction.OnNoTests) }, "Volver a las pruebas") { onAction(SectionEditAction.OnDismissSheet) }
        }
        EditSheet.INDICATION -> FpcSheet({ onAction(SectionEditAction.OnDismissSheet) }, "Indicación médica", "Lo que indicó el personal de salud. La sede lo verá en su ficha.") {
            MultiLineField(viewModel.form.fields.indication, "Ej. Volver en 6 meses para control", 300)
            Spacer(Modifier.height(14.dp))
            PillButton("Listo", { onAction(SectionEditAction.OnDismissSheet) }, Modifier.fillMaxWidth(), style = PillStyle.Primary)
        }
        null -> Unit
    }
}

@Composable
private fun SheetButtons(primary: String, onPrimary: () -> Unit, secondary: String, onSecondary: () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        PillButton(primary, onPrimary, Modifier.fillMaxWidth(), style = PillStyle.Primary)
        PillButton(secondary, onSecondary, Modifier.fillMaxWidth())
    }
}

@Composable
private fun Header(title: String, subtitle: String?, onBack: () -> Unit) {
    Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle(onBack) }
    Column(Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 12.dp, bottom = 4.dp)) {
        Text(title, style = Fpc.Title, color = Fpc.Ink)
        if (subtitle != null) Text(subtitle, style = Fpc.Small, color = Fpc.Text2, modifier = Modifier.padding(top = 8.dp))
    }
}

@Composable
private fun ColumnScope.Footer(content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp), content = content)
}

@Composable
private fun MultiLineField(state: TextFieldState, placeholder: String, max: Int, minHeight: Int = 120) {
    val shape = RoundedCornerShape(14.dp)
    val style = TextStyle(fontFamily = Fpc.Body.fontFamily, fontSize = 16.sp, lineHeight = 22.sp, color = Fpc.Ink)
    BasicTextField(
        state = state,
        modifier = Modifier.fillMaxWidth(),
        textStyle = style,
        cursorBrush = SolidColor(Fpc.Red),
        inputTransformation = InputTransformation { if (length > max) replace(max, length, "") },
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        lineLimits = TextFieldLineLimits.MultiLine(minHeightInLines = 4),
        decorator = { inner ->
            Column {
                Box(Modifier.fillMaxWidth().heightIn(min = minHeight.dp).border(1.dp, Fpc.LineStrong, shape).padding(horizontal = 14.dp, vertical = 12.dp)) {
                    if (state.text.isEmpty()) Text(placeholder, style = style, color = Fpc.Text3)
                    inner()
                }
                Text("${max - state.text.length} caracteres disponibles", style = Fpc.Caption, color = Fpc.Text2, modifier = Modifier.padding(top = 8.dp))
            }
        },
    )
}

// ------------------------------------------------------------------ consentimiento

@Composable
private fun ColumnScope.ConsentContent(state: SectionEditState, onAction: (SectionEditAction) -> Unit) {
    val pad = rememberSignaturePadState()
    val density = LocalDensity.current
    val first = state.name.substringBefore(' ')
    val text = state.consentText
    Header(
        "Consentimiento",
        if (state.minor) "Lee o explica el texto a quien acompaña a $first. Si acepta, firma en el recuadro." else "Lee o explica el texto a $first. Si acepta, firma en el recuadro.",
    ) { onAction(SectionEditAction.OnCancel) }
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Fpc.Page, vertical = 12.dp)) {
        when (state.savedConsent.status) {
            ConsentStatus.SIGNED -> Callout("Ya firmó${state.savedConsent.signerName?.let { " ($it)" }.orEmpty()}. Si firma de nuevo, se reemplaza la firma.", icon = FpcIcons.Check, background = Fpc.GreenSoft, color = Fpc.Green, modifier = Modifier.padding(bottom = 14.dp))
            ConsentStatus.REFUSED -> Callout("Antes no aceptó participar. Si ahora acepta, firma abajo.", modifier = Modifier.padding(bottom = 14.dp))
            ConsentStatus.PENDING -> Unit
        }
        if (text == null) {
            Callout("No hay texto de consentimiento descargado. Actualiza las campañas con señal.")
        } else {
            FpcCard(background = Fpc.Soft, border = Fpc.Soft, padding = PaddingValues(16.dp)) {
                Text(if (state.showLegal) text.legal else text.plain, style = Fpc.Small.copy(lineHeight = 23.sp), color = Fpc.Ink)
                Text("Versión ${text.version}", style = Fpc.Caption, color = Fpc.Text3, modifier = Modifier.padding(top = 10.dp))
            }
            UnderlineLink(if (state.showLegal) "Ver resumen" else "Ver texto completo", { onAction(SectionEditAction.OnToggleLegal) }, Modifier.padding(top = 6.dp))
        }
        Text("Firma de ${state.signerName.ifBlank { first }}", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(top = 18.dp, bottom = 10.dp))
        SignaturePad(pad, signerName = state.signerName, error = state.signatureError)
        if (state.signatureError) FieldErrorText("Falta la firma.")
        if (!pad.isEmpty) UnderlineLink("Borrar firma", { pad.clear() }, Modifier.padding(top = 4.dp))
    }
    Footer {
        PillButton("Acepto y firmo", { onAction(SectionEditAction.OnSign(pad.toImageBitmap(density))) }, Modifier.fillMaxWidth(), style = PillStyle.Primary, loading = state.saving)
        PillButton("No acepta", { onAction(SectionEditAction.OnRefuse) }, Modifier.fillMaxWidth())
    }
}

// ------------------------------------------------------------------ encuesta

@Composable
private fun ColumnScope.SurveyContent(state: SectionEditState, form: RecordForm, onAction: (SectionEditAction) -> Unit) {
    val questions = state.context.questions
    val answers = state.choices.answers
    if (state.showResult) return SurveyResult(state, onAction)
    if (questions.isEmpty()) {
        Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle({ onAction(SectionEditAction.OnCancel) }) }
        EmptyBlock(FpcIcons.Survey, "Esta actividad no tiene encuesta", "No hay preguntas para responder.") {}
        return
    }
    var index by rememberSaveable { mutableIntStateOf(questions.indexOfFirst { answers[it.id].isNullOrEmpty() }.coerceAtLeast(0)) }
    val q = questions[index.coerceIn(0, questions.size - 1)]
    val marked = answers[q.id].orEmpty()
    val answered = questions.count { !answers[it.id].isNullOrEmpty() }
    val last = index >= questions.size - 1
    fun advance() { if (last) onAction(SectionEditAction.OnFinishSurvey) else index++ }

    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        BackCircle({ if (index > 0) index-- else onAction(SectionEditAction.OnCancel) })
        Spacer(Modifier.weight(1f))
        Text("$answered de ${questions.size} respondidas", style = Fpc.Meta, color = Fpc.Text2)
        Spacer(Modifier.weight(1f))
        PillButton("Terminar", { onAction(SectionEditAction.OnFinishSurvey) }, height = 40.dp)
    }
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 16.dp)) {
        FpcCard(padding = PaddingValues(22.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Pregunta ${index + 1} de ${questions.size}", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.weight(1f))
                FpcTag(
                    when (q.question.type) {
                        QuestionType.YES_NO -> "Sí o no"
                        QuestionType.CORRECT -> "Una respuesta"
                        QuestionType.MULTIPLE -> "Varias opciones"
                        QuestionType.SINGLE -> "Una opción"
                    },
                )
            }
            Text(q.text, style = Fpc.Heading, color = Fpc.Ink, modifier = Modifier.padding(top = 14.dp, bottom = 18.dp))
            if (q.multiple) Text("Marca todas las que diga.", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(bottom = 10.dp))
            if (q.question.type == QuestionType.YES_NO) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    q.options.forEach { o ->
                        SelectPill(o.text, o.id in marked, { form.onAction(FormAction.Answer(q.id, o.id, false)) }, Modifier.weight(1f).height(52.dp))
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    q.options.forEach { o ->
                        ChoiceRow(o.text, o.id in marked, { form.onAction(FormAction.Answer(q.id, o.id, q.multiple)) }, multiple = q.multiple, shape = RoundedCornerShape(26.dp))
                    }
                }
            }
        }
    }
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        PillButton("Saltar", { advance() }, Modifier.weight(1f))
        PillButton(if (last) "Ver la nota" else "Siguiente", { advance() }, Modifier.weight(1.4f), style = PillStyle.Primary, enabled = marked.isNotEmpty(), loading = state.saving)
    }
}

@Composable
private fun ColumnScope.SurveyResult(state: SectionEditState, onAction: (SectionEditAction) -> Unit) {
    val questions = state.context.questions
    val answers = state.choices.answers
    val (score, max) = state.context.score(answers)
    val answered = questions.count { !answers[it.id].isNullOrEmpty() }
    val correctOnes = questions.filter { it.question.type == QuestionType.CORRECT }
    val hits = correctOnes.count { q -> q.question.score(answers[q.id].orEmpty()) > 0 }
    Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle({ onAction(SectionEditAction.OnDone) }, icon = FpcIcons.ArrowBack) }
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Fpc.Page)) {
        Row(Modifier.padding(top = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(18.dp).clip(CircleShape).background(Fpc.Ink), contentAlignment = Alignment.Center) {
                Icon(FpcIcons.Check, null, tint = Color.White, modifier = Modifier.size(11.dp))
            }
            Spacer(Modifier.width(8.dp))
            Text("Encuesta guardada", style = Fpc.Meta, color = Fpc.Text2)
        }
        Text("Nota de ${state.name.substringBefore(' ')}", style = Fpc.Display, color = Fpc.Ink, modifier = Modifier.padding(top = 10.dp))
        Row(
            Modifier.padding(top = 10.dp).clip(CircleShape).background(Fpc.AmberSoft).padding(horizontal = 12.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(FpcIcons.EyeOff, null, tint = Fpc.AmberText, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(8.dp))
            Text("Solo para ti. No se la muestres a la participante.", style = Fpc.MetaStrong, color = Fpc.AmberText)
        }
        if (state.context.scored) {
            FpcCard(Modifier.padding(top = 18.dp), padding = PaddingValues(20.dp)) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Text("$score", style = Fpc.Display.copy(fontSize = 48.sp, lineHeight = 50.sp), color = Fpc.Ink)
                    Text(" de $max puntos", style = Fpc.Body, color = Fpc.Text2, modifier = Modifier.padding(bottom = 8.dp, start = 4.dp))
                }
                Box(Modifier.padding(top = 12.dp).fillMaxWidth().height(6.dp).clip(CircleShape).background(Fpc.Soft)) {
                    Box(Modifier.fillMaxWidth(if (max > 0) score.toFloat() / max else 0f).height(6.dp).clip(CircleShape).background(Fpc.Ink))
                }
                Text(
                    "$answered de ${questions.size} respondidas" + if (correctOnes.isNotEmpty()) " · $hits de ${correctOnes.size} correctas" else "",
                    style = Fpc.Meta,
                    color = Fpc.Text2,
                    modifier = Modifier.padding(top = 12.dp),
                )
            }
        }
        Spacer(Modifier.height(8.dp))
        questions.forEachIndexed { i, q ->
            val marked = answers[q.id].orEmpty()
            val texts = marked.mapNotNull { m -> q.options.firstOrNull { it.id == m || it.text == m }?.text }
            Row(Modifier.fillMaxWidth().padding(vertical = 14.dp)) {
                Column(Modifier.weight(1f)) {
                    Text(q.text, style = Fpc.BodyMedium, color = Fpc.Ink)
                    Text(texts.joinToString(" · ").ifBlank { "Sin responder" }, style = Fpc.Small, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
                    if (q.question.type == QuestionType.CORRECT && marked.isNotEmpty()) {
                        val ok = q.question.score(marked) > 0
                        FpcTag(if (ok) "Correcta" else "Incorrecta", Modifier.padding(top = 6.dp), tone = if (ok) TagTone.Dark else TagTone.Red)
                    }
                }
                if (state.context.scored) {
                    Text("${q.question.score(marked)} de ${q.question.maxScore}", style = Fpc.MetaStrong, color = Fpc.Ink, modifier = Modifier.padding(start = 12.dp))
                }
            }
            if (i < questions.size - 1) Hairline()
        }
        Spacer(Modifier.height(12.dp))
    }
    Footer {
        PillButton("Listo", { onAction(SectionEditAction.OnDone) }, Modifier.fillMaxWidth(), style = PillStyle.Primary)
        PillButton("Volver a tomarla", { onAction(SectionEditAction.OnRestartSurvey) }, Modifier.fillMaxWidth())
    }
}

// ------------------------------------------------------------------ tamizaje

@Composable
private fun ColumnScope.ExamsContent(state: SectionEditState, form: RecordForm, onAction: (SectionEditAction) -> Unit, onOpenConsent: () -> Unit) {
    val c = state.choices
    val first = state.name.substringBefore(' ')
    Header("Pruebas de tamizaje", listOf(state.name, state.activityLabel).filter { it.isNotBlank() }.joinToString(" · ")) { onAction(SectionEditAction.OnCancel) }
    if (state.consentBlocked) {
        EmptyBlock(FpcIcons.Lock, "Primero, el consentimiento", "$first todavía no firma el consentimiento. Sin su firma no se pueden registrar pruebas.", Modifier.weight(1f)) {
            PillButton("Ir al consentimiento", onOpenConsent, Modifier.fillMaxWidth(), style = PillStyle.Primary)
        }
        return
    }
    val findings = c.exams.count { c.results[it]?.isFinding == true }
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
        if (!state.context.acceptsResults) {
            Callout("Los resultados de esta actividad los carga la sede. Aquí solo marca qué pruebas se tomó.", Modifier.padding(start = 20.dp, end = 20.dp, top = 14.dp))
        }
        state.context.exams.groupBy { it.typeName }.forEach { (type, exams) ->
            Row(Modifier.padding(start = 24.dp, end = 24.dp, top = 20.dp, bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                val color = exams.first().typeColorArgb?.let { Color(it) } ?: Fpc.Text3
                Box(Modifier.size(10.dp).clip(CircleShape).background(color))
                Spacer(Modifier.width(8.dp))
                Text(type, style = Fpc.Section, color = Fpc.Ink)
            }
            Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                exams.forEach { exam ->
                    val on = exam.id in c.exams
                    val result = c.results[exam.id]
                    val shape = RoundedCornerShape(Fpc.CardRadius)
                    Column(Modifier.fillMaxWidth().clip(shape).border(if (on) 2.dp else 1.dp, if (on) Fpc.Ink else Fpc.Line, shape)) {
                        ChoiceRow(
                            exam.name,
                            on,
                            { form.onAction(FormAction.ToggleExam(exam.id)) },
                            detail = if (on) "Se la tomó hoy" else null,
                            multiple = true,
                            shape = RoundedCornerShape(0.dp),
                            bordered = false,
                        )
                        if (on && state.context.acceptsResults) {
                            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
                                Text("Resultado", style = Fpc.Caption, color = Fpc.Text2, modifier = Modifier.padding(bottom = 8.dp))
                                val options = listOf(null to "Pendiente", ScreeningResult.NEGATIVE to "Negativo", ScreeningResult.SUSPECTED to "Sospechoso", ScreeningResult.POSITIVE to "Positivo")
                                options.chunked(2).forEach { row ->
                                    Row(Modifier.padding(bottom = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        row.forEach { (value, label) ->
                                            SelectPill(label, result == value, { form.onAction(FormAction.SetResult(exam.id, value)) }, Modifier.weight(1f), warn = value?.isFinding == true)
                                        }
                                    }
                                }
                                if (result?.isFinding == true) {
                                    Callout("Es un hallazgo. La sede revisará el caso para derivarlo a SEPA.", icon = FpcIcons.Alert, background = Fpc.RedSoft, color = Fpc.RedText)
                                }
                            }
                        } else if (on) {
                            Text("Resultado: lo carga la sede", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(start = 16.dp, bottom = 14.dp))
                        }
                    }
                }
            }
        }
        state.context.freeTextExams?.let {
            Text("También en esta campaña: $it. La registra la sede.", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(start = 24.dp, end = 24.dp, top = 14.dp))
        }
        Text("Para la sede", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(start = 24.dp, end = 24.dp, top = 22.dp, bottom = 4.dp))
        Column(Modifier.padding(horizontal = 24.dp)) {
            val indication = form.fields.indication.text.toString()
            Row(Modifier.fillMaxWidth().clickable { onActionSheet(onAction) }.padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Indicación médica", style = Fpc.BodyMedium, color = Fpc.Ink)
                    Text(indication.ifBlank { "Opcional" }, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
                }
                UnderlineLink(if (indication.isBlank()) "Agregar" else "Editar", { onActionSheet(onAction) })
            }
            Hairline()
            Row(
                Modifier.fillMaxWidth().clickable(enabled = findings == 0) { onAction(SectionEditAction.OnToggleFollowUp) }.padding(vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text("Necesita seguimiento", style = Fpc.BodyMedium, color = Fpc.Ink)
                    Text(if (findings > 0) "Se marca solo cuando hay un hallazgo" else "La sede la llamará para continuar", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
                }
                CampanasSwitch(c.followUp || findings > 0)
            }
        }
        Spacer(Modifier.height(20.dp))
    }
    Footer {
        val n = c.exams.size
        if (n > 0) {
            PillButton(if (n == 1) "Guardar 1 prueba" else "Guardar $n pruebas", { onAction(SectionEditAction.OnSave) }, Modifier.fillMaxWidth(), style = PillStyle.Primary, enabled = state.changed, loading = state.saving)
        } else {
            PillButton("No se tomó ninguna", { onActionNoTests(onAction) }, Modifier.fillMaxWidth())
        }
    }
}

private fun onActionSheet(onAction: (SectionEditAction) -> Unit) = onAction(SectionEditAction.OnOpenIndication)
private fun onActionNoTests(onAction: (SectionEditAction) -> Unit) = onAction(SectionEditAction.OnAskNoTests)

// ------------------------------------------------------------------ observación

@Composable
private fun ColumnScope.ObservationContent(state: SectionEditState, form: RecordForm, onAction: (SectionEditAction) -> Unit) {
    val audio = state.choices.audio
    Header("Observación", "Lo que quieras dejar anotado de ${state.name.substringBefore(' ')}: escríbelo o graba una nota de voz.") { onAction(SectionEditAction.OnCancel) }
    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Fpc.Page, vertical = 16.dp)) {
        MultiLineField(form.fields.observation, "Ej. Refiere dolor leve en la mama derecha desde hace un mes.", 500, minHeight = 140)
        Text("Nota de voz", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(top = 22.dp, bottom = 10.dp))
        when {
            state.audio.recording -> {
                FpcCard(background = Fpc.RedSoft, border = Fpc.RedSoft, padding = PaddingValues(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(10.dp).clip(CircleShape).background(Fpc.Red))
                        Spacer(Modifier.width(10.dp))
                        Text("Grabando…", style = Fpc.Strong, color = Fpc.RedText, modifier = Modifier.weight(1f))
                        PillButton("Detener", { onAction(SectionEditAction.OnRecordClick) }, leading = FpcIcons.Stop, height = 42.dp)
                    }
                }
            }
            audio != null -> {
                FpcCard(padding = PaddingValues(14.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(44.dp).clip(CircleShape).background(Fpc.Ink).clickable { onAction(SectionEditAction.OnPlayAudio) },
                            contentAlignment = Alignment.Center,
                        ) { Icon(if (state.audio.playing) FpcIcons.Stop else FpcIcons.Play, "Escuchar", tint = Color.White, modifier = Modifier.size(18.dp)) }
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Nota de voz", style = Fpc.Strong, color = Fpc.Ink)
                            Text(formatDuration(audio.durationMs), style = Fpc.Meta, color = Fpc.Text2)
                        }
                        UnderlineLink("Borrar", { onAction(SectionEditAction.OnDeleteAudio) })
                    }
                }
                Text("Transcripción (opcional)", style = Fpc.MetaStrong, color = Fpc.Ink, modifier = Modifier.padding(top = 16.dp, bottom = 8.dp))
                MultiLineField(form.fields.transcription, "Escribe lo que dice la nota, si ayuda.", 500, minHeight = 90)
            }
            else -> PillButton("Grabar nota de voz", { onAction(SectionEditAction.OnRecordClick) }, Modifier.fillMaxWidth(), leading = FpcIcons.Mic)
        }
        if (state.audio.failed) FieldErrorText("No se pudo grabar. Revisa el permiso del micrófono.")
    }
    Footer {
        PillButton("Guardar observación", { onAction(SectionEditAction.OnSave) }, Modifier.fillMaxWidth(), style = PillStyle.Primary, enabled = state.changed && !state.audio.recording, loading = state.saving)
    }
}

private fun formatDuration(ms: Long): String {
    val s = (ms / 1000).toInt()
    return "%d:%02d".format(s / 60, s % 60)
}

// ------------------------------------------------------------------ test grupal

/** Hoja para ingresar los puntajes del test grupal (antes y después de la charla). */
@Composable
fun GroupTestSheet(recordId: String, onDismiss: () -> Unit) {
    val args = remember(recordId) { SectionEditArgs(recordId, RecordSection.GROUP_TEST) }
    val viewModel: SectionEditViewModel = koinViewModel(key = "group-$recordId") { parametersOf(args) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        if (event == SectionEditEvent.Saved || event == SectionEditEvent.Close) onDismiss()
    }
    val max = state.context.groupTestMax ?: DEFAULT_GROUP_MAX
    FpcSheet(onDismiss, "Test grupal", "Puntajes de ${state.name.substringBefore(' ')} sobre $max. Si falta uno, se completa después.") {
        ScoreField("Antes de la charla", viewModel.form.fields.groupPre, state.groupPreError, max)
        Spacer(Modifier.height(12.dp))
        ScoreField("Después de la charla", viewModel.form.fields.groupPost, state.groupPostError, max, last = true) {
            viewModel.onAction(SectionEditAction.OnSave)
        }
        Spacer(Modifier.height(18.dp))
        PillButton("Guardar puntajes", { viewModel.onAction(SectionEditAction.OnSave) }, Modifier.fillMaxWidth(), style = PillStyle.Primary, enabled = state.changed, loading = state.saving)
    }
}

@Composable
private fun ScoreField(label: String, state: TextFieldState, error: Boolean, max: Int, last: Boolean = false, onDone: () -> Unit = {}) {
    val shape = RoundedCornerShape(14.dp)
    Column {
        Text(label, style = Fpc.MetaStrong, color = Fpc.Ink, modifier = Modifier.padding(bottom = 8.dp))
        BasicTextField(
            state = state,
            textStyle = TextStyle(fontFamily = Fpc.Body.fontFamily, fontSize = 22.sp, color = Fpc.Ink),
            cursorBrush = SolidColor(Fpc.Red),
            inputTransformation = InputTransformation {
                val clean = asCharSequence().filter { it.isDigit() }.take(3).toString()
                if (clean != asCharSequence().toString()) replace(0, length, clean)
            },
            // «Antes» pasa a «Después»; en «Después» la tecla de acción guarda.
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = if (last) ImeAction.Done else ImeAction.Next),
            onKeyboardAction = if (last) KeyboardActionHandler { onDone() } else null,
            lineLimits = TextFieldLineLimits.SingleLine,
            decorator = { inner ->
                Row(
                    Modifier.fillMaxWidth().border(if (error) 2.dp else 1.dp, if (error) Fpc.Error else Fpc.LineStrong, shape).padding(horizontal = 16.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.weight(1f)) { inner() }
                    Text("/ $max", style = Fpc.Body, color = Fpc.Text2)
                }
            },
        )
        if (error) FieldErrorText("Debe ser un número del 0 al $max.")
    }
}
