package pe.fpc.campanas.feature.registration

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalAutofillManager
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlin.math.absoluteValue
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.BackCircle
import pe.fpc.campanas.core.designsystem.component.ChoiceRow
import pe.fpc.campanas.core.designsystem.component.EmptyBlock
import pe.fpc.campanas.core.designsystem.component.FieldErrorText
import pe.fpc.campanas.core.designsystem.component.Fpc
import pe.fpc.campanas.core.designsystem.component.FpcCard
import pe.fpc.campanas.core.designsystem.component.FpcTag
import pe.fpc.campanas.core.designsystem.component.Hairline
import pe.fpc.campanas.core.designsystem.component.PillButton
import pe.fpc.campanas.core.designsystem.component.PillStyle
import pe.fpc.campanas.core.designsystem.component.SelectPill
import pe.fpc.campanas.core.designsystem.component.TagTone
import pe.fpc.campanas.core.designsystem.component.UnderlineLink
import pe.fpc.campanas.core.designsystem.icon.FpcIcons
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.Insurance
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.Sex
import pe.fpc.campanas.core.model.groupPhone
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.feature.registration.form.AdultRelationships
import pe.fpc.campanas.feature.registration.form.RecordForm
import pe.fpc.campanas.feature.registration.form.Relationships
import pe.fpc.campanas.feature.registration.ui.InputKind
import pe.fpc.campanas.feature.registration.ui.QuestionHead
import pe.fpc.campanas.feature.registration.ui.StepField
import pe.fpc.campanas.feature.registration.ui.rememberShake
import pe.fpc.campanas.feature.registration.ui.shake

@Composable
fun RegistrationRoot(
    args: RegistrationArgs,
    key: String,
    onExit: () -> Unit,
    onOpenRecord: (String) -> Unit,
    onRegisterAnother: (activityId: String) -> Unit,
    onOpenSection: (recordId: String, section: RecordSection) -> Unit,
) {
    val viewModel: RegistrationViewModel = koinViewModel(key = key) { parametersOf(args) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            RegistrationEvent.Exit -> onExit()
            is RegistrationEvent.OpenRecord -> onOpenRecord(event.recordId)
            is RegistrationEvent.RegisterAnother -> onRegisterAnother(event.activityId)
            is RegistrationEvent.OpenSection -> onOpenSection(event.recordId, event.section)
        }
    }
    RegistrationScreen(state, viewModel.form, viewModel::onAction, onExit)
}

@Composable
fun RegistrationScreen(state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit, onExit: () -> Unit) {
    when {
        state.loading -> Box(Modifier.fillMaxSize().background(Color.White))
        state.missingActivity || state.accessClosed -> Unavailable(state, onExit)
        state.saved != null -> SavedHub(state.saved, onAction, onExit)
        state.summary -> Summary(state, form, onAction)
        else -> Carousel(state, form, onAction)
    }
}

@Composable
private fun Unavailable(state: RegistrationState, onExit: () -> Unit) {
    Column(Modifier.fillMaxSize().background(Color.White).systemBarsPadding()) {
        Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle(onExit) }
        EmptyBlock(
            icon = if (state.accessClosed) FpcIcons.Lock else FpcIcons.Calendar,
            title = if (state.accessClosed) "Tu acceso a esta campaña no está abierto" else "Esta actividad ya no está en el teléfono",
            body = if (state.accessClosed) "Pide a tu coordinador que revise tus fechas de acceso." else "Actualiza las campañas desde Inicio y vuelve a intentarlo.",
        ) { PillButton("Volver", onExit, Modifier.fillMaxWidth()) }
    }
}

// ------------------------------------------------------------------ tarjetas

@Composable
private fun Carousel(state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit) {
    BackHandler { onAction(RegistrationAction.OnPrevious) }
    // El documento y el nombre no son un usuario y una contraseña: que el gestor de contraseñas
    // no ofrezca guardarlos al pasar de paso ni al salir.
    val autofill = LocalAutofillManager.current
    LaunchedEffect(state.index) { autofill?.cancel() }
    DisposableEffect(autofill) { onDispose { autofill?.cancel() } }
    val pager = rememberPagerState(initialPage = state.index) { state.steps.size }
    LaunchedEffect(state.index, state.steps.size) {
        if (pager.currentPage != state.index) pager.animateScrollToPage(state.index)
    }
    val keyboard = LocalSoftwareKeyboardController.current
    val textStep = state.step.isText()
    LaunchedEffect(state.step) { if (!textStep) keyboard?.hide() }
    val shake = rememberShake(state.errorTick)

    Column(Modifier.fillMaxSize().background(Fpc.Warm).systemBarsPadding().imePadding()) {
        Row(Modifier.fillMaxWidth().padding(start = 8.dp, end = 16.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            NavArrow(FpcIcons.Back, "Anterior", enabled = true) { onAction(RegistrationAction.OnPrevious) }
            NavArrow(FpcIcons.Forward, "Siguiente", enabled = state.index < state.steps.size - 1) { onAction(RegistrationAction.OnNext) }
            Spacer(Modifier.weight(1f))
            Text("${state.index + 1} de ${state.steps.size}", style = Fpc.Meta, color = Fpc.Text2)
            Spacer(Modifier.weight(1f))
            PillButton(
                if (state.fromSummary) "Resumen" else "Terminar",
                { onAction(RegistrationAction.OnFinish) },
                height = 40.dp,
            )
        }
        HorizontalPager(
            state = pager,
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(horizontal = 30.dp),
            pageSpacing = 14.dp,
            userScrollEnabled = false,
            verticalAlignment = Alignment.CenterVertically,
            key = { state.steps.getOrNull(it)?.name ?: it.toString() },
        ) { page ->
            val step = state.steps.getOrNull(page) ?: return@HorizontalPager
            val active = page == state.index
            val distance = ((pager.currentPage - page) + pager.currentPageOffsetFraction).absoluteValue.coerceIn(0f, 1f)
            Column(
                Modifier
                    .fillMaxWidth()
                    .graphicsLayer {
                        val scale = 1f - 0.06f * distance
                        scaleX = scale
                        scaleY = scale
                        alpha = 1f - 0.35f * distance
                    }
                    .then(if (active) Modifier.shake(shake) else Modifier)
                    .shadow(if (active) 18.dp else 4.dp, RoundedCornerShape(28.dp), ambientColor = Color(0x22000000), spotColor = Color(0x22000000))
                    .clip(RoundedCornerShape(28.dp))
                    .background(Color.White)
                    .heightIn(max = 620.dp)
                    .verticalScroll(rememberScrollState())
                    .padding(24.dp),
            ) {
                StepContent(step, active, state, form, onAction)
            }
        }
        PillButton(
            text = if (state.fromSummary) "Listo" else "Siguiente",
            onClick = { onAction(RegistrationAction.OnNext) },
            style = PillStyle.Primary,
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 8.dp, bottom = 14.dp),
        )
    }
}

private fun Step.isText() = this in setOf(Step.DOC_NUMBER, Step.NAME, Step.AGE, Step.GUARDIAN_NAME, Step.PHONE, Step.COMPANION_NAME, Step.COMPANION_PHONE)

@Composable
private fun NavArrow(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, enabled: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.size(44.dp).clip(CircleShape).clickable(enabled = enabled, onClickLabel = label, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, label, tint = if (enabled) Fpc.Ink else Fpc.Text3, modifier = Modifier.size(22.dp))
    }
}

@Composable
private fun ColumnScope.StepContent(step: Step, active: Boolean, state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit) {
    val c = state.choices
    val f = form.fields
    val error = state.error.takeIf { active }
    val next = { onAction(RegistrationAction.OnNext) }
    val companion = f.extraContactName.text.toString().trim().substringBefore(' ').ifBlank { "el acompañante" }
    when (step) {
        Step.DOC_TYPE -> {
            QuestionHead(FpcIcons.Id, "¿Qué documento tiene?", "Si no tiene ninguno, igual se puede registrar.")
            Options(
                listOf(DocChoice.DNI to "DNI", DocChoice.CE to "Carné de extranjería", DocChoice.CPP to "Permiso temporal (CPP)", DocChoice.NONE to "No tiene documento"),
                state.docChoice,
            ) { onAction(RegistrationAction.OnDocChoice(it)) }
            error?.let { FieldErrorText(it) }
        }
        Step.DOC_NUMBER -> {
            val type = c.documentType
            QuestionHead(FpcIcons.Id, "Número de ${type.label()}", "${type.length} dígitos.")
            StepField(f.document, InputKind.Digits, if (type == DocumentType.DNI) "45678912" else "001234567", active, error, next, maxLength = type.length)
            state.matches.forEach { m -> MatchCard(m, onAction) }
        }
        Step.NAME -> {
            QuestionHead(FpcIcons.User, "¿Cómo se llama?", "Nombres y apellidos, como en su documento.")
            StepField(f.fullName, InputKind.Name, "Rosa Quispe Mamani", active, error, next, maxLength = 80, showCounter = true)
        }
        Step.SEX -> {
            QuestionHead(FpcIcons.User, "Sexo", null)
            Options(listOf(Sex.FEMALE to "Mujer", Sex.MALE to "Hombre"), c.sex) { onAction(RegistrationAction.OnSex(it)) }
            error?.let { FieldErrorText(it) }
        }
        Step.AGE -> {
            QuestionHead(FpcIcons.Cake, "¿Cuántos años tiene?", "Años cumplidos.")
            StepField(f.age, InputKind.Digits, "42", active, error, next, maxLength = 3)
        }
        Step.GUARDIAN_NAME -> {
            QuestionHead(FpcIcons.Group, "¿Quién la acompaña?", "Es menor de edad: su acompañante firma el consentimiento.")
            StepField(f.guardianName, InputKind.Name, "Nombre del acompañante", active, error, next)
        }
        Step.GUARDIAN_RELATION -> {
            QuestionHead(FpcIcons.Group, "Parentesco", "Qué es del menor quien lo acompaña.")
            Chips(Relationships, c.relationship) { onAction(RegistrationAction.OnGuardianRelation(it)) }
            error?.let { FieldErrorText(it) }
        }
        Step.INSURANCE -> {
            QuestionHead(FpcIcons.Shield, "¿Qué seguro tiene?", null)
            Options(listOf(Insurance.SIS to "SIS", Insurance.ESSALUD to "EsSalud", Insurance.OTHER to "Otro seguro"), c.insurance) {
                onAction(RegistrationAction.OnInsurance(it))
            }
            error?.let { FieldErrorText(it) }
        }
        Step.CONTACT -> {
            val center = state.healthCenter.ifBlank { "el centro de salud de la campaña" }
            QuestionHead(
                FpcIcons.Chat,
                "¿Cómo la contactamos?",
                "Para avisarle resultados o citas. Si no tiene celular ni acompañante con uno, $center (el centro de salud de la campaña) se comunica con ella.",
            )
            Options(
                listOf(ContactMode.SELF to "Su propio celular", ContactMode.COMPANION to "Un acompañante", ContactMode.HEALTH_CENTER to "El centro de salud"),
                state.contact,
            ) { onAction(RegistrationAction.OnContact(it)) }
            error?.let { FieldErrorText(it) }
        }
        Step.PHONE -> {
            QuestionHead(FpcIcons.Phone, "¿Cuál es su celular?", "SEPA la llamará a este número.")
            StepField(f.phone, InputKind.Phone, "987 654 321", active, error, next)
        }
        Step.COMPANION_NAME -> {
            QuestionHead(FpcIcons.Group, "¿Cómo se llama el acompañante?", "Quien recibirá la llamada por ella.")
            StepField(f.extraContactName, InputKind.Name, "Juan Quispe", active, error, next)
        }
        Step.COMPANION_RELATION -> {
            QuestionHead(FpcIcons.Group, "Parentesco de $companion con la paciente", null)
            Chips(AdultRelationships, c.contactRelation) { onAction(RegistrationAction.OnCompanionRelation(it)) }
            error?.let { FieldErrorText(it) }
        }
        Step.COMPANION_PHONE -> {
            QuestionHead(FpcIcons.Phone, "Celular de $companion", "SEPA llamará a $companion para avisarle.")
            StepField(f.extraPhone, InputKind.Phone, "987 654 321", active, error, next)
        }
    }
}

@Composable
private fun <T> Options(options: List<Pair<T, String>>, selected: T?, onSelect: (T) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        options.forEach { (value, label) ->
            ChoiceRow(label, selected == value, { onSelect(value) }, shape = RoundedCornerShape(28.dp))
        }
    }
}

@Composable
private fun Chips(options: List<String>, selected: String?, onSelect: (String) -> Unit) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { option -> SelectPill(option, selected == option, { onSelect(option) }) }
    }
}

@Composable
private fun MatchCard(match: MatchUi, onAction: (RegistrationAction) -> Unit) {
    FpcCard(Modifier.padding(top = 16.dp), background = Fpc.Soft, border = Fpc.Soft, padding = PaddingValues(14.dp)) {
        Text(if (match.sameActivity) "Ya está registrada en esta actividad" else "Ya se registró antes", style = Fpc.MetaStrong, color = Fpc.Ink)
        Text("${match.name} · ${match.where}", style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
        Row(Modifier.padding(top = 6.dp)) {
            if (match.sameActivity) {
                UnderlineLink("Abrir su ficha", { onAction(RegistrationAction.OnOpenMatch(match.recordId)) })
            } else {
                UnderlineLink("Usar sus datos", { onAction(RegistrationAction.OnUseMatch(match.recordId)) })
            }
        }
    }
}

// ------------------------------------------------------------------ resumen

private data class SummaryRow(val label: String, val value: String?, val step: Step)

@Composable
private fun Summary(state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit) {
    BackHandler { onAction(RegistrationAction.OnSummaryBack) }
    val c = state.choices
    val f = form.fields
    val rows = buildList {
        add(
            SummaryRow(
                "Tipo de documento",
                when (state.docChoice) {
                    DocChoice.DNI -> "DNI"
                    DocChoice.CE -> "Carné de extranjería"
                    DocChoice.CPP -> "Permiso temporal (CPP)"
                    DocChoice.NONE -> "No tiene documento"
                    null -> null
                },
                Step.DOC_TYPE,
            ),
        )
        if (state.docChoice != DocChoice.NONE) add(SummaryRow("Número de documento", form.document.ifBlank { null }, Step.DOC_NUMBER))
        add(SummaryRow("Nombre", form.fullName.ifBlank { null }, Step.NAME))
        add(SummaryRow("Sexo", c.sex?.let { if (it == Sex.FEMALE) "Mujer" else "Hombre" }, Step.SEX))
        add(SummaryRow("Edad", form.age?.let { "$it años" }, Step.AGE))
        if (state.minor) {
            add(SummaryRow("Acompañante que firma", f.guardianName.text.toString().ifBlank { null }, Step.GUARDIAN_NAME))
            add(SummaryRow("Parentesco", c.relationship, Step.GUARDIAN_RELATION))
        }
        if (!state.awareness) {
            add(SummaryRow("Seguro", c.insurance?.let { when (it) { Insurance.SIS -> "SIS"; Insurance.ESSALUD -> "EsSalud"; Insurance.OTHER -> "Otro seguro" } }, Step.INSURANCE))
        }
        add(
            SummaryRow(
                "Contacto",
                when (state.contact) {
                    ContactMode.SELF -> "A su propio celular"
                    ContactMode.COMPANION -> "Por un acompañante"
                    ContactMode.HEALTH_CENTER -> "${state.healthCenter.ifBlank { "El centro de salud" }} se comunica con ella"
                    null -> null
                },
                Step.CONTACT,
            ),
        )
        when (state.contact) {
            ContactMode.SELF -> add(SummaryRow("Celular", form.phone.ifBlank { null }?.let(::groupPhone), Step.PHONE))
            ContactMode.COMPANION -> {
                add(SummaryRow("Acompañante", f.extraContactName.text.toString().ifBlank { null }, Step.COMPANION_NAME))
                add(SummaryRow("Parentesco", c.contactRelation, Step.COMPANION_RELATION))
                add(SummaryRow("Celular del acompañante", f.extraPhone.text.toString().ifBlank { null }?.let(::groupPhone), Step.COMPANION_PHONE))
            }
            else -> Unit
        }
    }
    Column(Modifier.fillMaxSize().background(Color.White).systemBarsPadding()) {
        Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle({ onAction(RegistrationAction.OnSummaryBack) }, icon = FpcIcons.ArrowBack) }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Text(
                if (state.editing) "Datos de ${form.fullName.substringBefore(' ')}" else "Revisa la ficha",
                style = Fpc.Display,
                color = Fpc.Ink,
                modifier = Modifier.padding(start = Fpc.Page, end = Fpc.Page, top = 28.dp, bottom = 18.dp),
            )
            rows.forEachIndexed { i, row ->
                Row(Modifier.fillMaxWidth().padding(horizontal = Fpc.Page, vertical = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(row.label, style = Fpc.BodyMedium, color = Fpc.Ink)
                        Text(row.value ?: "Sin registrar", style = Fpc.Small, color = Fpc.Text2, modifier = Modifier.padding(top = 2.dp))
                    }
                    Text(
                        if (row.value == null) "Agregar" else "Editar",
                        style = Fpc.SmallStrong.copy(textDecoration = TextDecoration.Underline),
                        color = Fpc.Ink,
                        modifier = Modifier.clickable { onAction(RegistrationAction.OnEdit(row.step)) }.padding(8.dp),
                    )
                }
                if (i < rows.size - 1) Hairline(Modifier.padding(horizontal = Fpc.Page))
            }
            Spacer(Modifier.height(16.dp))
        }
        PillButton(
            if (state.editing) "Guardar cambios" else "Guardar ficha",
            { onAction(RegistrationAction.OnSave) },
            style = PillStyle.Primary,
            enabled = form.fullName.isNotBlank(),
            loading = state.saving,
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp),
        )
    }
}

// ------------------------------------------------------------------ ficha guardada

@Composable
private fun SavedHub(saved: SavedUi, onAction: (RegistrationAction) -> Unit, onExit: () -> Unit) {
    BackHandler(onBack = onExit)
    val consentPending = saved.requiresConsent && saved.consent == ConsentStatus.PENDING
    val refused = saved.consent == ConsentStatus.REFUSED
    val examsLocked = saved.requiresConsent && saved.consent != ConsentStatus.SIGNED
    Column(Modifier.fillMaxSize().background(Color.White).systemBarsPadding()) {
        Row(Modifier.padding(start = 16.dp, top = 12.dp)) { BackCircle(onExit) }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Fpc.Page)) {
            Row(Modifier.padding(top = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(20.dp).clip(CircleShape).background(Fpc.Ink), contentAlignment = Alignment.Center) {
                    Icon(FpcIcons.Check, null, tint = Color.White, modifier = Modifier.size(12.dp))
                }
                Spacer(Modifier.width(8.dp))
                Text("Ficha guardada · se envía sola, aun sin señal", style = Fpc.Meta, color = Fpc.Text2)
            }
            Text("¿Qué sigue con ${saved.firstName}?", style = Fpc.Display, color = Fpc.Ink, modifier = Modifier.padding(top = 14.dp))
            UnderlineLink("Ver su ficha", { onAction(RegistrationAction.OnViewRecord) }, Modifier.padding(top = 6.dp))
            Spacer(Modifier.height(18.dp))
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (saved.requiresConsent) {
                    NextCard(
                        icon = FpcIcons.Pen,
                        title = "Consentimiento",
                        detail = when (saved.consent) {
                            ConsentStatus.SIGNED -> "Firmado"
                            ConsentStatus.REFUSED -> "No aceptó participar"
                            ConsentStatus.PENDING -> "Que lea o escuche el texto y firme en el teléfono"
                        },
                        tag = if (consentPending) "Primero" else null,
                        done = !consentPending,
                    ) { onAction(RegistrationAction.OnOpenSection(RecordSection.CONSENT)) }
                }
                if (saved.surveyQuestions > 0 && !refused) {
                    NextCard(
                        icon = FpcIcons.Survey,
                        title = "Encuesta",
                        detail = if (saved.surveyAnswered) "Respondida" else "${saved.surveyQuestions} preguntas",
                        done = saved.surveyAnswered,
                    ) { onAction(RegistrationAction.OnOpenSection(RecordSection.SURVEY)) }
                }
                if (saved.screening != null && !examsLocked) {
                    NextCard(
                        icon = FpcIcons.Flask,
                        title = "Pruebas de tamizaje",
                        detail = if (saved.examsDone) "Registradas" else saved.screening,
                        done = saved.examsDone,
                    ) { onAction(RegistrationAction.OnOpenSection(RecordSection.EXAMS)) }
                }
            }
            if (saved.screening != null && examsLocked && !refused) {
                Text("Disponible cuando firme el consentimiento:", style = Fpc.Section, color = Fpc.Ink, modifier = Modifier.padding(top = 32.dp, bottom = 14.dp))
                Box(Modifier.alpha(0.38f)) {
                    NextCard(FpcIcons.Flask, "Pruebas de tamizaje", saved.screening, onClick = null)
                }
            }
            Text(
                "Lo que falte se completa después desde su ficha, en el orden que quieras.",
                style = Fpc.Meta,
                color = Fpc.Text3,
                modifier = Modifier.padding(top = 24.dp, bottom = 16.dp),
            )
        }
        PillButton(
            "Registrar a otra persona",
            { onAction(RegistrationAction.OnRegisterAnother) },
            leading = FpcIcons.User,
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 16.dp),
        )
    }
}

@Composable
private fun NextCard(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    detail: String,
    tag: String? = null,
    done: Boolean = false,
    onClick: (() -> Unit)?,
) {
    val shape = RoundedCornerShape(Fpc.CardRadius)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .border(1.dp, Fpc.Line, shape)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .padding(18.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(title, style = Fpc.Section, color = Fpc.Ink)
                if (tag != null) {
                    Spacer(Modifier.width(8.dp))
                    FpcTag(tag, tone = TagTone.Dark)
                }
                if (done) {
                    Spacer(Modifier.width(8.dp))
                    Icon(FpcIcons.Check, null, tint = Fpc.Green, modifier = Modifier.size(16.dp))
                }
            }
            Text(detail, style = Fpc.Meta, color = Fpc.Text2, modifier = Modifier.padding(top = 4.dp))
        }
        Spacer(Modifier.width(14.dp))
        Icon(icon, null, tint = Fpc.Ink, modifier = Modifier.size(34.dp))
    }
}

