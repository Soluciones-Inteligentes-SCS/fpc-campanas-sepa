package pe.fpc.campanas.feature.registration.edit

import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.CampanasBottomSheet
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.component.QuietButton
import pe.fpc.campanas.core.designsystem.component.ScreenHeader
import pe.fpc.campanas.core.designsystem.component.rememberSignaturePadState
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.feature.registration.R
import pe.fpc.campanas.feature.registration.form.CompanionSection
import pe.fpc.campanas.feature.registration.form.ConsentSection
import pe.fpc.campanas.feature.registration.form.ContactSection
import pe.fpc.campanas.feature.registration.form.DocumentSection
import pe.fpc.campanas.feature.registration.form.ExamsSection
import pe.fpc.campanas.feature.registration.form.GroupTestSection
import pe.fpc.campanas.feature.registration.form.FormAction
import pe.fpc.campanas.feature.registration.form.IdentitySection
import pe.fpc.campanas.feature.registration.form.ObservationSection
import pe.fpc.campanas.feature.registration.form.QuestionSection
import pe.fpc.campanas.feature.registration.form.RecordForm
import pe.fpc.campanas.feature.registration.ui.FieldActions
import pe.fpc.campanas.feature.registration.ui.StepScaffold

@Composable
fun SectionEditRoot(args: SectionEditArgs, onClose: () -> Unit, onSaved: () -> Unit) {
    val viewModel: SectionEditViewModel = koinViewModel(key = "${args.recordId}/${args.section}") { parametersOf(args) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    val micPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        viewModel.onAction(SectionEditAction.OnPermissionResult(granted))
    }
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            SectionEditEvent.Close -> onClose()
            SectionEditEvent.Saved -> onSaved()
            SectionEditEvent.RequestMicPermission -> micPermission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }
    BackHandler { viewModel.onAction(SectionEditAction.OnCancel) }
    SectionEditScreen(state = state, form = viewModel.form, onAction = viewModel::onAction)
}

@Composable
fun sectionTitle(section: RecordSection): String = stringResource(
    when (section) {
        RecordSection.DOCUMENT -> R.string.reg_section_document
        RecordSection.IDENTITY -> R.string.reg_section_identity
        RecordSection.CONTACT -> R.string.reg_section_contact
        RecordSection.COMPANION -> R.string.reg_section_companion
        RecordSection.CONSENT -> R.string.reg_step_consent
        RecordSection.EXAMS -> R.string.reg_step_exams
        RecordSection.SURVEY -> R.string.reg_step_survey
        RecordSection.OBSERVATION -> R.string.reg_section_observation
        RecordSection.GROUP_TEST -> R.string.reg_section_group_test
    },
)

@Composable
fun SectionEditScreen(state: SectionEditState, form: RecordForm, onAction: (SectionEditAction) -> Unit) {
    val c = CampanasTheme.colors
    if (state.loading) {
        Box(Modifier.fillMaxSize().background(c.surface))
        return
    }
    if (state.notFound) {
        Column(Modifier.fillMaxSize().background(c.surface).padding(CampanasTheme.spacing.page)) {
            EmptyState(
                title = stringResource(R.string.edit_not_found_title),
                body = stringResource(R.string.edit_not_found_body),
                action = stringResource(R.string.reg_back),
                onAction = { onAction(SectionEditAction.OnConfirmDiscard) },
            )
        }
        return
    }
    val pad = rememberSignaturePadState()
    val density = LocalDensity.current
    val formAction: (FormAction) -> Unit = { onAction(SectionEditAction.Form(it)) }
    val spacing = CampanasTheme.spacing

    StepScaffold(
        header = { ScreenHeader(title = sectionTitle(state.section), subtitle = state.name) },
        actions = {
            val cancel: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit = {
                QuietButton(
                    text = stringResource(R.string.edit_cancel),
                    onClick = { onAction(SectionEditAction.OnCancel) },
                    modifier = Modifier.weight(1f),
                )
            }
            when {
                state.lockedReason != null -> FieldActions(
                    primary = stringResource(R.string.reg_back),
                    onPrimary = { onAction(SectionEditAction.OnConfirmDiscard) },
                )
                state.section == RecordSection.CONSENT -> FieldActions(
                    primary = stringResource(R.string.reg_consent_accept),
                    onPrimary = { onAction(SectionEditAction.OnSign(pad.toImageBitmap(density))) },
                    primaryEnabled = !pad.isEmpty && state.consentText != null,
                    loading = state.saving,
                ) {
                    cancel()
                    QuietButton(
                        text = stringResource(R.string.reg_consent_refuse),
                        onClick = { onAction(SectionEditAction.OnRefuse) },
                        modifier = Modifier.weight(1f),
                    )
                }
                else -> FieldActions(
                    primary = stringResource(R.string.edit_save),
                    onPrimary = { onAction(SectionEditAction.OnSave) },
                    primaryEnabled = state.changed,
                    loading = state.saving,
                ) { cancel() }
            }
        },
    ) {
        state.lockedReason?.let {
            InlineAlert(text = it, tone = Tone.Gray, modifier = Modifier.padding(bottom = spacing.lg))
        }
        val enabled = state.lockedReason == null
        if (!enabled) return@StepScaffold
        when (state.section) {
            RecordSection.DOCUMENT -> {
                DocumentSection(form = form, choices = state.choices, error = state.documentError, onAction = formAction)
                if (state.duplicate) {
                    InlineAlert(
                        text = stringResource(R.string.edit_duplicate),
                        tone = Tone.Red,
                        modifier = Modifier.padding(top = spacing.lg),
                    )
                }
            }
            RecordSection.IDENTITY -> IdentitySection(
                form = form,
                choices = state.choices,
                formType = state.context.form,
                nameError = state.nameError,
                ageError = state.ageError,
                onAction = formAction,
            )
            RecordSection.CONTACT -> ContactSection(
                form = form,
                choices = state.choices,
                minor = state.minor,
                phoneError = state.phoneError,
                extraPhoneError = state.extraPhoneError,
                onAction = formAction,
            )
            RecordSection.COMPANION -> CompanionSection(
                form = form,
                choices = state.choices,
                nameError = state.companionError,
                onAction = formAction,
                minor = state.minor,
            )
            RecordSection.CONSENT -> ConsentSection(
                text = state.consentText,
                handoverTo = state.signerName.ifBlank { state.name },
                signerName = state.signerName,
                pad = pad,
                signatureError = state.signatureError,
                showLegal = state.showLegal,
                onToggleLegal = { onAction(SectionEditAction.OnToggleLegal) },
            )
            RecordSection.EXAMS -> ExamsSection(context = state.context, choices = state.choices, onAction = formAction)
            RecordSection.SURVEY -> Column(verticalArrangement = Arrangement.spacedBy(spacing.xxl * 2)) {
                if (state.context.scored) {
                    val (points, max) = state.context.score(state.choices.answers)
                    InlineAlert(text = stringResource(R.string.reg_survey_score_long, points, max), tone = Tone.Gray)
                }
                state.context.questions.forEach { question ->
                    QuestionSection(
                        question = question,
                        selected = state.choices.answers[question.id].orEmpty(),
                        onAnswer = { formAction(FormAction.Answer(question.id, it, question.multiple)) },
                        compact = true,
                    )
                }
            }
            RecordSection.GROUP_TEST -> GroupTestSection(
                form = form,
                max = state.context.groupTestMax ?: DEFAULT_GROUP_MAX,
                preError = state.groupPreError,
                postError = state.groupPostError,
            )
            RecordSection.OBSERVATION -> ObservationSection(
                form = form,
                choices = state.choices,
                audio = state.audio,
                onRecord = { onAction(SectionEditAction.OnRecordClick) },
                onPlay = { onAction(SectionEditAction.OnPlayAudio) },
                onDeleteAudio = { onAction(SectionEditAction.OnDeleteAudio) },
            )
        }
    }

    when (state.sheet) {
        EditSheet.DISCARD -> CampanasBottomSheet(
            onDismissRequest = { onAction(SectionEditAction.OnDismissSheet) },
            title = stringResource(R.string.edit_discard_title),
        ) {
            PrimaryButton(
                text = stringResource(R.string.edit_discard_confirm),
                onClick = { onAction(SectionEditAction.OnConfirmDiscard) },
                modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp),
            )
            QuietButton(
                text = stringResource(R.string.edit_keep_editing),
                onClick = { onAction(SectionEditAction.OnDismissSheet) },
                modifier = Modifier.fillMaxWidth().padding(top = spacing.sm),
            )
        }
        EditSheet.REFUSE -> CampanasBottomSheet(
            onDismissRequest = { onAction(SectionEditAction.OnDismissSheet) },
            title = stringResource(R.string.reg_refuse_title, state.name),
            description = stringResource(R.string.edit_refuse_desc),
        ) {
            PrimaryButton(
                text = stringResource(R.string.reg_refuse_confirm),
                onClick = { onAction(SectionEditAction.OnConfirmRefuse) },
                modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp),
            )
            QuietButton(
                text = stringResource(R.string.reg_back),
                onClick = { onAction(SectionEditAction.OnDismissSheet) },
                modifier = Modifier.fillMaxWidth().padding(top = spacing.sm),
            )
        }
        null -> Unit
    }
}
