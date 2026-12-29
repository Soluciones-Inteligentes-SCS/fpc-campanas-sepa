package pe.fpc.campanas.feature.registration

import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.collections.immutable.toImmutableList
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.CampanasBottomSheet
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.HorizontalLine
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.LinkButton
import pe.fpc.campanas.core.designsystem.component.LinearMeter
import pe.fpc.campanas.core.designsystem.component.MissingBanner
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.component.QuietButton
import pe.fpc.campanas.core.designsystem.component.ScreenHeader
import pe.fpc.campanas.core.designsystem.component.SmallButton
import pe.fpc.campanas.core.designsystem.component.rememberSignaturePadState
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.groupPhone
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.feature.registration.form.CompanionSection
import pe.fpc.campanas.feature.registration.form.ConsentSection
import pe.fpc.campanas.feature.registration.form.ContactSection
import pe.fpc.campanas.feature.registration.form.DocumentSection
import pe.fpc.campanas.feature.registration.form.ExamsSection
import pe.fpc.campanas.feature.registration.form.FormAction
import pe.fpc.campanas.feature.registration.form.IdentitySection
import pe.fpc.campanas.feature.registration.form.ObservationSection
import pe.fpc.campanas.feature.registration.form.QuestionSection
import pe.fpc.campanas.feature.registration.form.RecordForm
import pe.fpc.campanas.feature.registration.form.documentTypeLabel
import pe.fpc.campanas.feature.registration.form.resultLabel
import pe.fpc.campanas.feature.registration.ui.FieldActions
import pe.fpc.campanas.feature.registration.ui.StepScaffold

@Composable
fun RegistrationRoot(
    args: RegistrationArgs,
    key: String,
    onExit: () -> Unit,
    onOpenRecord: (recordId: String) -> Unit,
    onRegisterAnother: (activityId: String) -> Unit,
) {
    val viewModel: RegistrationViewModel = koinViewModel(key = key) { parametersOf(args) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    val micPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        viewModel.onAction(RegistrationAction.OnPermissionResult(granted))
    }
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            RegistrationEvent.Exit -> onExit()
            is RegistrationEvent.OpenRecord -> onOpenRecord(event.recordId)
            is RegistrationEvent.RegisterAnother -> onRegisterAnother(event.activityId)
            RegistrationEvent.RequestMicPermission -> micPermission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }
    BackHandler { viewModel.onAction(RegistrationAction.OnBack) }
    RegistrationScreen(state = state, form = viewModel.form, onAction = viewModel::onAction)
}

@Composable
fun RegistrationScreen(state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit) {
    val c = CampanasTheme.colors
    when {
        state.loading -> Box(Modifier.fillMaxSize().background(c.surface))
        state.missingActivity -> Column(
            Modifier
                .fillMaxSize()
                .background(c.surface)
                .statusBarsPadding()
                .padding(CampanasTheme.spacing.page),
        ) {
            EmptyState(
                title = stringResource(R.string.reg_missing_activity_title),
                body = stringResource(R.string.reg_missing_activity_body),
                action = stringResource(R.string.reg_go_today),
                onAction = { onAction(RegistrationAction.OnGoToday) },
            )
        }
        state.accessClosed -> Column(
            Modifier
                .fillMaxSize()
                .background(c.surface)
                .statusBarsPadding()
                .padding(CampanasTheme.spacing.page),
        ) {
            EmptyState(
                title = stringResource(R.string.reg_access_closed_title),
                body = stringResource(R.string.reg_access_closed_body),
                action = stringResource(R.string.reg_go_today),
                onAction = { onAction(RegistrationAction.OnGoToday) },
            )
        }
        state.outcome != null -> OutcomeScreen(state.outcome, onAction)
        else -> StepScreen(state, form, onAction)
    }

    when (state.sheet) {
        RegSheet.PHONE_READBACK -> CampanasBottomSheet(
            onDismissRequest = { onAction(RegistrationAction.OnFixPhone) },
            title = stringResource(R.string.reg_readback_title),
            description = stringResource(R.string.reg_readback_desc),
        ) {
            Text(
                text = state.phoneReadback,
                style = CampanasTheme.typography.displayLarge.copy(fontSize = 34.sp, letterSpacing = 1.sp),
                color = c.heading,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = CampanasTheme.spacing.xl),
            )
            SheetButtons(
                primary = stringResource(R.string.reg_readback_ok),
                onPrimary = { onAction(RegistrationAction.OnConfirmPhone) },
                secondary = stringResource(R.string.reg_readback_fix),
                onSecondary = { onAction(RegistrationAction.OnFixPhone) },
            )
        }
        RegSheet.NO_TESTS -> CampanasBottomSheet(
            onDismissRequest = { onAction(RegistrationAction.OnDismissSheet) },
            title = stringResource(R.string.reg_no_tests_title),
            description = stringResource(R.string.reg_no_tests_desc),
        ) {
            SheetButtons(
                primary = stringResource(R.string.reg_no_tests_confirm),
                onPrimary = { onAction(RegistrationAction.OnNoTests) },
                secondary = stringResource(R.string.reg_back_to_tests),
                onSecondary = { onAction(RegistrationAction.OnDismissSheet) },
            )
        }
        RegSheet.REFUSE -> CampanasBottomSheet(
            onDismissRequest = { onAction(RegistrationAction.OnDismissSheet) },
            title = stringResource(R.string.reg_refuse_title, form.fullName.ifBlank { stringResource(R.string.reg_the_person) }),
            description = stringResource(R.string.reg_refuse_desc),
        ) {
            SheetButtons(
                primary = stringResource(R.string.reg_refuse_confirm),
                onPrimary = { onAction(RegistrationAction.OnConfirmRefuse) },
                secondary = stringResource(R.string.reg_back),
                onSecondary = { onAction(RegistrationAction.OnDismissSheet) },
            )
        }
        null -> Unit
    }
}

@Composable
private fun SheetButtons(primary: String, onPrimary: () -> Unit, secondary: String, onSecondary: () -> Unit) {
    PrimaryButton(text = primary, onClick = onPrimary, modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp))
    QuietButton(text = secondary, onClick = onSecondary, modifier = Modifier.fillMaxWidth().padding(top = CampanasTheme.spacing.sm))
}

@Composable
private fun stepTitle(state: RegistrationState): String = stringResource(
    when (state.step) {
        RegStep.DOCUMENT -> R.string.reg_step_document
        RegStep.PERSON -> R.string.reg_step_person
        RegStep.CONSENT -> R.string.reg_step_consent
        RegStep.EXAMS -> R.string.reg_step_exams
        RegStep.SURVEY -> R.string.reg_step_survey
        RegStep.REVIEW -> R.string.reg_step_review
    },
)

@Composable
private fun StepScreen(state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit) {
    val spacing = CampanasTheme.spacing
    val pad = rememberSignaturePadState()
    val density = LocalDensity.current
    val formAction: (FormAction) -> Unit = { onAction(RegistrationAction.Form(it)) }
    val back: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit = {
        QuietButton(
            text = stringResource(if (state.step == RegStep.DOCUMENT) R.string.reg_exit else R.string.reg_back),
            onClick = { onAction(RegistrationAction.OnBack) },
            modifier = Modifier.weight(1f),
        )
    }
    // Orden libre: con la persona creada, se guarda y lo demás se completa desde su ficha.
    val saveNow: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit = {
        QuietButton(
            text = stringResource(R.string.reg_save_now),
            onClick = { onAction(RegistrationAction.OnSaveNow) },
            modifier = Modifier.weight(1f),
        )
    }

    StepScaffold(
        header = {
            ScreenHeader(
                title = stepTitle(state),
                subtitle = "${state.campaignName} · ${state.activityLabel}",
                progress = (state.stepNumber - 1) to state.stepCount,
            )
        },
        actions = {
            when (state.step) {
                RegStep.CONSENT -> FieldActions(
                    primary = stringResource(R.string.reg_consent_accept),
                    onPrimary = { onAction(RegistrationAction.OnSign(pad.toImageBitmap(density))) },
                    primaryEnabled = !pad.isEmpty && state.consentText != null,
                ) {
                    back()
                    QuietButton(
                        text = stringResource(R.string.reg_consent_refuse),
                        onClick = { onAction(RegistrationAction.OnRefuse) },
                        modifier = Modifier.weight(1f),
                    )
                    if (!state.returnToReview) saveNow()
                }
                RegStep.SURVEY -> {
                    val question = state.context.questions.getOrNull(state.questionIndex)
                    val answered = question != null && !state.choices.answers[question.id].isNullOrEmpty()
                    FieldActions(
                        primary = stringResource(R.string.reg_next),
                        onPrimary = { onAction(RegistrationAction.OnContinue) },
                        primaryEnabled = answered,
                    ) {
                        back()
                        QuietButton(
                            text = stringResource(R.string.reg_skip),
                            onClick = { onAction(RegistrationAction.OnSkipQuestion) },
                            modifier = Modifier.weight(1f),
                        )
                        if (!state.returnToReview) saveNow()
                    }
                }
                RegStep.REVIEW -> FieldActions(
                    primary = stringResource(if (state.missing.isEmpty()) R.string.reg_save else R.string.reg_save_anyway),
                    onPrimary = { onAction(RegistrationAction.OnSave) },
                    loading = state.saving,
                ) { back() }
                RegStep.DOCUMENT -> FieldActions(
                    primary = stringResource(R.string.reg_continue),
                    onPrimary = { onAction(RegistrationAction.OnContinue) },
                    primaryEnabled = state.blockingMatch == null,
                ) { back() }
                else -> FieldActions(
                    primary = stringResource(if (state.returnToReview) R.string.reg_back_to_review else R.string.reg_continue),
                    onPrimary = { onAction(RegistrationAction.OnContinue) },
                ) {
                    back()
                    if (!state.returnToReview) saveNow()
                }
            }
        },
    ) {
        when (state.step) {
            RegStep.DOCUMENT -> {
                DocumentSection(
                    form = form,
                    choices = state.choices,
                    error = state.documentError,
                    onAction = formAction,
                    onDone = { onAction(RegistrationAction.OnContinue) },
                )
                // Espacio reservado: el resultado de la búsqueda no empuja nada hacia arriba.
                Column(
                    verticalArrangement = Arrangement.spacedBy(spacing.sm),
                    modifier = Modifier
                        .padding(top = spacing.xl)
                        .heightIn(min = 120.dp),
                ) {
                    state.blockingMatch?.let { match ->
                        InlineAlert(text = stringResource(R.string.reg_match_same, match.name), tone = Tone.Amber)
                        SmallButton(text = stringResource(R.string.reg_match_open), onClick = { onAction(RegistrationAction.OnOpenMatch(match.recordId)) })
                    }
                    if (state.blockingMatch == null) {
                        state.matches.take(2).forEach { match ->
                            CampanasCard {
                                Text(text = match.name, style = CampanasTheme.typography.value, color = CampanasTheme.colors.text)
                                Text(
                                    text = stringResource(R.string.reg_match_other, match.where),
                                    style = CampanasTheme.typography.bodySmall,
                                    color = CampanasTheme.colors.textSecondary,
                                )
                                SmallButton(
                                    text = stringResource(R.string.reg_match_use),
                                    onClick = { onAction(RegistrationAction.OnUseMatch(match.recordId)) },
                                    filled = true,
                                    modifier = Modifier.padding(top = spacing.sm),
                                )
                            }
                        }
                    }
                    Text(
                        text = stringResource(R.string.reg_doc_required),
                        style = CampanasTheme.typography.bodySmall,
                        color = CampanasTheme.colors.textSecondary,
                    )
                }
            }
            RegStep.PERSON -> {
                IdentitySection(
                    form = form,
                    choices = state.choices,
                    formType = state.context.form,
                    nameError = state.nameError,
                    ageError = state.ageError,
                    onAction = formAction,
                )
                SectionTitle(stringResource(R.string.reg_section_companion))
                when {
                    state.minor -> CompanionSection(form = form, choices = state.choices, nameError = state.companionError, onAction = formAction)
                    state.choices.showCompanion -> {
                        CompanionSection(
                            form = form,
                            choices = state.choices,
                            nameError = false,
                            onAction = formAction,
                            minor = false,
                        )
                        LinkButton(text = stringResource(R.string.reg_remove_companion), onClick = { formAction(FormAction.ToggleCompanion) })
                    }
                    else -> LinkButton(text = stringResource(R.string.reg_add_companion), onClick = { formAction(FormAction.ToggleCompanion) })
                }
                SectionTitle(stringResource(R.string.reg_section_contact))
                ContactSection(
                    form = form,
                    choices = state.choices,
                    minor = state.minor,
                    phoneError = state.phoneError,
                    extraPhoneError = state.extraPhoneError,
                    onAction = formAction,
                )
            }
            RegStep.CONSENT -> ConsentSection(
                text = state.consentText,
                handoverTo = state.signerName.ifBlank { stringResource(R.string.reg_the_person) },
                signerName = state.signerName,
                pad = pad,
                signatureError = state.signatureError,
                showLegal = state.showLegal,
                onToggleLegal = { onAction(RegistrationAction.OnToggleLegal) },
            )
            RegStep.EXAMS -> ExamsSection(context = state.context, choices = state.choices, onAction = formAction)
            RegStep.SURVEY -> state.context.questions.getOrNull(state.questionIndex)?.let { question ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = stringResource(R.string.reg_question_of, state.questionIndex + 1, state.context.questions.size),
                        style = CampanasTheme.typography.label,
                        color = CampanasTheme.colors.textSecondary,
                        modifier = Modifier.weight(1f),
                    )
                    // Puntaje que se va sumando con lo marcado (no se escribe a mano).
                    if (state.context.scored) {
                        val (points, max) = state.context.score(state.choices.answers)
                        Text(
                            text = stringResource(R.string.reg_survey_score, points, max),
                            style = CampanasTheme.typography.label,
                            color = CampanasTheme.colors.heading,
                        )
                    }
                }
                LinearMeter(
                    progress = (state.questionIndex + 1f) / state.context.questions.size,
                    modifier = Modifier.padding(top = spacing.xs, bottom = spacing.xl),
                )
                QuestionSection(
                    question = question,
                    selected = state.choices.answers[question.id].orEmpty(),
                    onAnswer = { onAction(RegistrationAction.OnAnswer(it)) },
                )
            }
            RegStep.REVIEW -> ReviewContent(state, form, onAction)
        }
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        style = CampanasTheme.typography.titleSmall,
        color = CampanasTheme.colors.heading,
        modifier = Modifier.padding(top = CampanasTheme.spacing.xxl * 1.5f, bottom = CampanasTheme.spacing.md),
    )
}

@Composable
internal fun missingLabel(item: MissingItem): String = stringResource(
    when (item) {
        MissingItem.DOCUMENT -> R.string.reg_missing_document
        MissingItem.NAME -> R.string.reg_missing_name
        MissingItem.SEX -> R.string.reg_missing_sex
        MissingItem.AGE -> R.string.reg_missing_age
        MissingItem.PHONE -> R.string.reg_missing_phone
        MissingItem.INSURANCE -> R.string.reg_missing_insurance
        MissingItem.COMPANION -> R.string.reg_missing_companion
        MissingItem.CONSENT -> R.string.reg_missing_consent
        MissingItem.RESULTS -> R.string.reg_missing_results
        MissingItem.SURVEY -> R.string.reg_missing_survey
    },
)

/** M-55: lo que falta, el resumen (cada fila lleva a su paso) y la observación opcional. */
@Composable
private fun ReviewContent(state: RegistrationState, form: RecordForm, onAction: (RegistrationAction) -> Unit) {
    val spacing = CampanasTheme.spacing
    val choices = state.choices
    val none = stringResource(R.string.reg_missing_value)
    if (state.missing.isNotEmpty()) {
        MissingBanner(
            title = stringResource(R.string.reg_missing_title),
            body = stringResource(R.string.reg_missing_body),
            items = state.missing.map { missingLabel(it) }.toImmutableList(),
            onItem = { onAction(RegistrationAction.OnJumpTo(state.missing[it])) },
            modifier = Modifier.padding(bottom = spacing.lg),
        )
    }
    CampanasCard(contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = spacing.card, vertical = spacing.xxs)) {
        ReviewRow(
            label = documentTypeLabel(choices.documentType),
            value = form.document.ifBlank { stringResource(R.string.reg_no_document) },
            onClick = { onAction(RegistrationAction.OnEditStep(RegStep.DOCUMENT)) },
        )
        HorizontalLine()
        ReviewRow(
            label = stringResource(R.string.reg_name),
            value = listOfNotNull(form.fullName.ifBlank { null }, form.age?.let { stringResource(R.string.reg_age_years, it) })
                .joinToString(" · ").ifBlank { none },
            onClick = { onAction(RegistrationAction.OnEditStep(RegStep.PERSON)) },
        )
        HorizontalLine()
        ReviewRow(
            label = stringResource(R.string.reg_phone),
            value = form.phone.takeIf { it.isNotEmpty() }?.let(::groupPhone) ?: none,
            onClick = { onAction(RegistrationAction.OnEditStep(RegStep.PERSON)) },
        )
        if (state.minor || form.fields.guardianName.text.isNotBlank()) {
            HorizontalLine()
            ReviewRow(
                label = stringResource(R.string.reg_section_companion),
                value = listOfNotNull(form.fields.guardianName.text.toString().ifBlank { null }, choices.relationship)
                    .joinToString(" · ").ifBlank { none },
                onClick = { onAction(RegistrationAction.OnEditStep(RegStep.PERSON)) },
            )
        }
        if (RegStep.CONSENT in state.steps) {
            HorizontalLine()
            ReviewRow(
                label = stringResource(R.string.reg_step_consent),
                value = when (choices.consent.status) {
                    ConsentStatus.SIGNED -> stringResource(R.string.reg_consent_signed_by, choices.consent.signerName)
                    ConsentStatus.REFUSED -> stringResource(R.string.reg_consent_refused)
                    ConsentStatus.PENDING -> none
                },
                onClick = { onAction(RegistrationAction.OnEditStep(RegStep.CONSENT)) },
            )
        }
        if (RegStep.EXAMS in state.steps) {
            HorizontalLine()
            val exams = state.context.exams.filter { it.id in choices.exams }
            val resultNames = exams.associate { it.id to resultLabel(choices.results[it.id]) }
            ReviewRow(
                label = stringResource(R.string.reg_step_exams),
                value = when {
                    exams.isEmpty() && choices.testTaken == false -> stringResource(R.string.reg_exams_none)
                    exams.isEmpty() -> none
                    state.context.acceptsResults -> exams.joinToString("\n") { "${it.name}: ${resultNames[it.id]}" }
                    else -> exams.joinToString(" · ") { it.name }
                },
                onClick = { onAction(RegistrationAction.OnEditStep(RegStep.EXAMS)) },
            )
        }
        if (RegStep.SURVEY in state.steps) {
            HorizontalLine()
            val total = state.context.questions.size
            val answered = state.context.questions.count { !choices.answers[it.id].isNullOrEmpty() }
            val score = if (state.context.scored) state.context.score(choices.answers) else null
            ReviewRow(
                label = stringResource(R.string.reg_step_survey),
                value = stringResource(R.string.reg_survey_answered, answered, total) +
                    (score?.let { " · " + stringResource(R.string.reg_survey_score, it.first, it.second) } ?: ""),
                onClick = { onAction(RegistrationAction.OnEditStep(RegStep.SURVEY)) },
            )
        }
    }
    SectionTitle(stringResource(R.string.reg_section_observation))
    ObservationSection(
        form = form,
        choices = choices,
        audio = state.audio,
        onRecord = { onAction(RegistrationAction.OnRecordClick) },
        onPlay = { onAction(RegistrationAction.OnPlayAudio) },
        onDeleteAudio = { onAction(RegistrationAction.OnDeleteAudio) },
    )
}

@Composable
private fun ReviewRow(label: String, value: String, onClick: () -> Unit) {
    val c = CampanasTheme.colors
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(role = Role.Button, onClick = onClick)
            .heightIn(min = 56.dp)
            .padding(vertical = CampanasTheme.spacing.md),
    ) {
        Text(text = label, style = CampanasTheme.typography.bodySmall, color = c.textSecondary, modifier = Modifier.weight(0.9f))
        Text(
            text = value,
            style = CampanasTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
            color = c.text,
            textAlign = TextAlign.End,
            modifier = Modifier.weight(1.6f),
        )
        Icon(
            CampanasIcons.ChevronRight,
            contentDescription = null,
            tint = c.textTertiary,
            modifier = Modifier
                .padding(start = 8.dp)
                .size(16.dp),
        )
    }
}

/** M-56 y M-57: la acción principal queda donde estaba «Guardar», para encadenar. */
@Composable
private fun OutcomeScreen(outcome: RegOutcome, onAction: (RegistrationAction) -> Unit) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    Column(
        Modifier
            .fillMaxSize()
            .background(c.surface)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(horizontal = spacing.page * 1.5f),
        ) {
            val tone = CampanasTheme.tones[if (outcome is RegOutcome.Saved) Tone.Green else Tone.Gray]
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(72.dp)
                    .background(tone.soft, CircleShape),
            ) {
                Icon(
                    if (outcome is RegOutcome.Saved) CampanasIcons.Check else CampanasIcons.Close,
                    contentDescription = null,
                    tint = tone.content,
                    modifier = Modifier.size(36.dp),
                )
            }
            Text(
                text = when (outcome) {
                    is RegOutcome.Saved -> stringResource(R.string.reg_saved_title, outcome.name)
                    is RegOutcome.Closed -> stringResource(R.string.reg_closed_title, outcome.name.ifBlank { stringResource(R.string.reg_the_person) })
                },
                style = CampanasTheme.typography.titleMedium,
                color = c.heading,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = spacing.xl),
            )
            Text(
                text = when (outcome) {
                    is RegOutcome.Saved -> stringResource(R.string.reg_saved_body)
                    is RegOutcome.Closed -> stringResource(R.string.reg_closed_body)
                },
                style = CampanasTheme.typography.bodyLarge,
                color = c.textSecondary,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = spacing.sm),
            )
            if (outcome is RegOutcome.Saved && outcome.hasFinding) {
                InlineAlert(
                    text = stringResource(R.string.reg_saved_finding),
                    tone = Tone.Amber,
                    modifier = Modifier.padding(top = spacing.xl),
                )
            }
        }
        FieldActions(
            primary = stringResource(R.string.reg_register_another),
            onPrimary = { onAction(RegistrationAction.OnRegisterAnother) },
        ) {
            if (outcome is RegOutcome.Saved) {
                QuietButton(
                    text = stringResource(R.string.reg_view_record),
                    onClick = { onAction(RegistrationAction.OnViewRecord) },
                    modifier = Modifier.weight(1f),
                )
            }
            QuietButton(
                text = stringResource(R.string.reg_go_today),
                onClick = { onAction(RegistrationAction.OnGoToday) },
                modifier = Modifier.weight(1f),
            )
        }
    }
}
