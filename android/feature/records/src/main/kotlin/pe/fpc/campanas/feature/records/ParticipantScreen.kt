package pe.fpc.campanas.feature.records

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.collections.immutable.toImmutableList
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.CampanasIconButton
import pe.fpc.campanas.core.designsystem.component.ConflictChoice
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.HorizontalLine
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.Item
import pe.fpc.campanas.core.designsystem.component.MissingBanner
import pe.fpc.campanas.core.designsystem.component.OutlineButton
import pe.fpc.campanas.core.designsystem.component.SectionSummary
import pe.fpc.campanas.core.designsystem.component.SmallButton
import pe.fpc.campanas.core.designsystem.component.Status
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.FindingStage
import pe.fpc.campanas.core.model.Insurance
import pe.fpc.campanas.core.model.MissingItem
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.ResultOrigin
import pe.fpc.campanas.core.model.ScreeningResult
import pe.fpc.campanas.core.model.Sex
import pe.fpc.campanas.core.model.SyncState
import pe.fpc.campanas.core.model.groupPhone
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.core.ui.SignatureThumbnail
import pe.fpc.campanas.core.ui.formatAgo
import pe.fpc.campanas.core.ui.formatShortDate
import pe.fpc.campanas.core.ui.formatShortDateTime

@Composable
fun ParticipantRoot(
    recordId: String,
    onBack: () -> Unit,
    onEdit: (recordId: String, section: String) -> Unit,
    onOpen: (recordId: String) -> Unit,
    onRegister: (activityId: String, documentType: String, document: String) -> Unit,
) {
    val viewModel: ParticipantViewModel = koinViewModel(key = recordId) { parametersOf(recordId) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is ParticipantDetailEvent.Edit -> onEdit(event.recordId, event.section.wire)
            is ParticipantDetailEvent.Open -> onOpen(event.recordId)
            is ParticipantDetailEvent.Register -> onRegister(event.activityId, event.documentType, event.document)
        }
    }
    ParticipantScreen(state = state, onBack = onBack, onAction = viewModel::onAction)
}

@Composable
fun ParticipantScreen(state: ParticipantDetailState, onBack: () -> Unit, onAction: (ParticipantDetailAction) -> Unit) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    Column(
        Modifier
            .fillMaxSize()
            .background(c.background)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .background(c.surface)
                .padding(horizontal = spacing.xs, vertical = spacing.xs),
        ) {
            CampanasIconButton(icon = CampanasIcons.ChevronLeft, contentDescription = stringResource(R.string.part_back), onClick = onBack)
            Text(
                text = stringResource(R.string.part_detail_title),
                style = CampanasTheme.typography.titleSmall,
                color = c.heading,
                modifier = Modifier.semantics { heading() },
            )
        }
        HorizontalLine(color = c.outline)
        val record = state.record
        if (record == null) {
            if (!state.loading) {
                EmptyState(
                    title = stringResource(R.string.part_detail_missing_title),
                    body = stringResource(R.string.part_detail_missing_body),
                    modifier = Modifier.padding(spacing.page),
                )
            }
            return@Column
        }
        Column(
            verticalArrangement = Arrangement.spacedBy(spacing.md),
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = spacing.page, vertical = spacing.xxl),
        ) {
            Header(state, record)
            SyncProblem(record, onAction)
            state.conflict?.let { conflict ->
                ConflictChoice(
                    title = stringResource(
                        R.string.part_conflict_title,
                        conflict.byName?.let(::shortName) ?: stringResource(R.string.part_someone),
                        sectionLabel(conflict.section).lowercase(),
                    ),
                    mineLabel = stringResource(R.string.part_conflict_mine),
                    mine = sectionLines(state, record, conflict.section).joinToString(" · ").ifBlank { "—" },
                    theirsLabel = stringResource(R.string.part_conflict_theirs, conflict.byName?.let(::shortName) ?: stringResource(R.string.part_someone)),
                    theirs = conflict.serverSummary,
                    onMine = { onAction(ParticipantDetailAction.OnResolve(keepMine = true)) },
                    onTheirs = { onAction(ParticipantDetailAction.OnResolve(keepMine = false)) },
                )
            }
            if (state.missing.isNotEmpty()) {
                MissingBanner(
                    title = stringResource(R.string.part_missing_title),
                    items = state.missing.map { missingLabel(it) }.toImmutableList(),
                    onItem = { onAction(ParticipantDetailAction.OnMissing(state.missing[it])) },
                )
            }
            if (record.missingForSepa.isNotEmpty()) {
                InlineAlert(
                    text = stringResource(R.string.part_missing_sepa, record.missingForSepa.joinToString(", ")),
                    tone = Tone.Amber,
                )
            }
            if (state.findings.isNotEmpty()) {
                FindingsCard(state)
            }
            state.sections.forEach { section ->
                SectionSummary(
                    title = sectionLabel(section),
                    lines = sectionLines(state, record, section).ifEmpty { listOf(stringResource(R.string.part_missing_value)) }.toImmutableList(),
                    editLabel = stringResource(R.string.part_edit),
                    onEdit = { onAction(ParticipantDetailAction.OnEdit(section)) },
                    lockedReason = record.locks[section],
                    pending = if (section in record.dirtySections) stringResource(R.string.part_pending_section) else null,
                    extra = if (section == RecordSection.CONSENT && record.consent.signaturePath != null) {
                        {
                            SignatureThumbnail(
                                path = record.consent.signaturePath!!,
                                contentDescription = stringResource(R.string.part_signature),
                                modifier = Modifier
                                    .padding(top = spacing.sm)
                                    .size(width = 160.dp, height = 64.dp),
                            )
                        }
                    } else {
                        null
                    },
                )
            }
            if (state.others.isNotEmpty() || state.registerHere != null) {
                Text(
                    text = stringResource(R.string.part_other_activities),
                    style = CampanasTheme.typography.label,
                    color = c.textSecondary,
                    modifier = Modifier.padding(top = spacing.md),
                )
                state.others.forEach { other ->
                    Item(title = other.label, onClick = { onAction(ParticipantDetailAction.OnOpen(other.recordId)) })
                }
                if (state.registerHere != null) {
                    OutlineButton(
                        text = stringResource(R.string.part_register_here),
                        onClick = { onAction(ParticipantDetailAction.OnRegisterHere) },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
            Text(
                text = listOfNotNull(
                    stringResource(
                        R.string.part_registered_by,
                        record.registeredByName?.let(::shortName) ?: stringResource(R.string.part_someone),
                        formatShortDateTime(record.createdAt),
                    ),
                    record.updatedByName?.takeIf { it != record.registeredByName }?.let {
                        stringResource(R.string.part_edited_by, shortName(it) ?: it, formatAgo(record.updatedAt))
                    },
                ).joinToString("\n"),
                style = CampanasTheme.typography.bodySmall,
                color = c.textSecondary,
                modifier = Modifier.padding(top = spacing.md),
            )
        }
    }
}

@Composable
private fun Header(state: ParticipantDetailState, record: BeneficiaryRecord) {
    val c = CampanasTheme.colors
    Column {
        Text(text = record.fullName.ifBlank { "—" }, style = CampanasTheme.typography.titleMedium, color = c.heading)
        Text(
            text = listOfNotNull(
                record.documentLabel ?: stringResource(R.string.part_no_document),
                record.age?.let { stringResource(R.string.part_age, it) },
                record.sex?.let { stringResource(if (it == Sex.FEMALE) R.string.part_female else R.string.part_male) },
            ).joinToString(" · "),
            style = CampanasTheme.typography.bodyMedium,
            color = c.textSecondary,
        )
        Text(
            text = listOf(state.campaignName, state.activityLabel).filter { it.isNotBlank() }.joinToString(" · "),
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
            modifier = Modifier.padding(top = 2.dp),
        )
        Row(Modifier.padding(top = CampanasTheme.spacing.sm)) {
            when {
                record.conflict != null || record.syncState == SyncState.FAILED -> Status(stringResource(R.string.part_sync_problem), Tone.Red)
                record.hasLocalChanges -> Status(stringResource(R.string.part_sync_pending), Tone.Amber)
                else -> Status(stringResource(R.string.part_sync_done), Tone.Green)
            }
        }
    }
}

@Composable
private fun SyncProblem(record: BeneficiaryRecord, onAction: (ParticipantDetailAction) -> Unit) {
    val error = record.syncError ?: return
    if (record.conflict != null) return
    CampanasCard {
        InlineAlert(text = syncErrorText(error), tone = Tone.Red)
        SmallButton(
            text = stringResource(R.string.part_retry),
            onClick = { onAction(ParticipantDetailAction.OnRetry) },
            filled = true,
            modifier = Modifier.padding(top = CampanasTheme.spacing.sm),
        )
    }
}

@Composable
internal fun syncErrorText(code: String): String = stringResource(
    when (code) {
        "DUPLICATE_DOCUMENT" -> R.string.part_err_duplicate
        "INVALID_PHONE" -> R.string.part_err_phone
        "INVALID_DOCUMENT" -> R.string.part_err_document
        "SECTION_LOCKED", "FINDING_ALREADY_SENT" -> R.string.part_err_locked
        "RECORD_NOT_FOUND" -> R.string.part_err_not_found
        else -> R.string.part_err_generic
    },
)

@Composable
private fun FindingsCard(state: ParticipantDetailState) {
    val c = CampanasTheme.colors
    CampanasCard {
        Text(text = stringResource(R.string.part_sepa_title), style = CampanasTheme.typography.label, color = c.textSecondary)
        state.findings.forEach { finding ->
            Column(Modifier.padding(top = CampanasTheme.spacing.sm)) {
                Text(
                    text = "${state.examNames[finding.examId] ?: finding.examId} · ${resultText(finding.result)}",
                    style = CampanasTheme.typography.value,
                    color = c.text,
                )
                Text(
                    text = listOfNotNull(stageLabel(finding.stage), finding.stageAt?.let(::formatShortDate)).joinToString(" · "),
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                )
                if (finding.unreachable) {
                    Text(
                        text = stringResource(R.string.part_unreachable, finding.contactAttempts),
                        style = CampanasTheme.typography.bodySmall,
                        color = CampanasTheme.tones[Tone.Amber].content,
                    )
                }
            }
        }
    }
}

@Composable
fun stageLabel(stage: FindingStage): String = stringResource(
    when (stage) {
        FindingStage.IN_REVIEW -> R.string.stage_in_review
        FindingStage.SENT -> R.string.stage_sent
        FindingStage.CONTACTED -> R.string.stage_contacted
        FindingStage.ACTIVE -> R.string.stage_active
        FindingStage.NOT_ENROLLED -> R.string.stage_not_enrolled
    },
)

@Composable
fun resultText(result: ScreeningResult): String = stringResource(
    when (result) {
        ScreeningResult.NEGATIVE -> R.string.result_negative
        ScreeningResult.SUSPECTED -> R.string.result_suspected
        ScreeningResult.POSITIVE -> R.string.result_positive
    },
)

@Composable
private fun sectionLabel(section: RecordSection): String = stringResource(
    when (section) {
        RecordSection.DOCUMENT -> R.string.section_document
        RecordSection.IDENTITY -> R.string.section_identity
        RecordSection.CONTACT -> R.string.section_contact
        RecordSection.COMPANION -> R.string.section_companion
        RecordSection.CONSENT -> R.string.section_consent
        RecordSection.EXAMS -> R.string.section_exams
        RecordSection.SURVEY -> R.string.section_survey
        RecordSection.OBSERVATION -> R.string.section_observation
        RecordSection.GROUP_TEST -> R.string.section_group_test
    },
)

@Composable
private fun missingLabel(item: MissingItem): String = stringResource(
    when (item) {
        MissingItem.DOCUMENT -> R.string.missing_document
        MissingItem.NAME -> R.string.missing_name
        MissingItem.SEX -> R.string.missing_sex
        MissingItem.AGE -> R.string.missing_age
        MissingItem.PHONE -> R.string.missing_phone
        MissingItem.INSURANCE -> R.string.missing_insurance
        MissingItem.COMPANION -> R.string.missing_companion
        MissingItem.CONSENT -> R.string.missing_consent
        MissingItem.RESULTS -> R.string.missing_results
        MissingItem.SURVEY -> R.string.missing_survey
    },
)

/** Resumen de una sección en una o dos líneas. Vacío = le falta. */
@Composable
private fun sectionLines(state: ParticipantDetailState, r: BeneficiaryRecord, section: RecordSection): List<String> = when (section) {
    RecordSection.DOCUMENT -> listOfNotNull(r.documentLabel)
    RecordSection.IDENTITY -> listOf(
        listOfNotNull(
            r.fullName.ifBlank { null },
            r.sex?.let { stringResource(if (it == Sex.FEMALE) R.string.part_female else R.string.part_male) },
            r.age?.let { stringResource(R.string.part_age, it) },
            r.insurance?.let {
                when (it) {
                    Insurance.SIS -> "SIS"
                    Insurance.ESSALUD -> "EsSalud"
                    Insurance.OTHER -> stringResource(R.string.part_insurance_other)
                }
            },
        ).joinToString(" · "),
    )
    RecordSection.CONTACT -> listOfNotNull(
        r.phone.takeIf { it.isNotBlank() }?.let(::groupPhone),
        r.extraPhone?.let {
            val who = listOfNotNull(r.extraContactName, r.extraContactRelation?.let { rel -> "($rel)" }).joinToString(" ")
            stringResource(R.string.part_extra_contact, who, groupPhone(it))
        },
    )
    RecordSection.COMPANION -> listOfNotNull(
        listOfNotNull(r.guardianName, r.guardianRelationship).joinToString(" · ").ifBlank { null },
    )
    RecordSection.CONSENT -> listOfNotNull(
        when (r.consent.status) {
            ConsentStatus.SIGNED -> stringResource(R.string.part_consent_signed, r.consent.signerName) +
                (r.consent.templateVersion?.let { " · v$it" } ?: "")
            ConsentStatus.REFUSED -> stringResource(R.string.part_consent_refused)
            ConsentStatus.PENDING -> null
        },
    )
    RecordSection.EXAMS -> when {
        r.examsTaken.isEmpty() && r.testTaken == false -> listOf(stringResource(R.string.part_exams_none))
        else -> r.examsTaken.map { exam ->
            val result = r.examResults[exam]
            val origin = if (r.examResultOrigins[exam] == ResultOrigin.HQ) " " + stringResource(R.string.part_result_hq) else ""
            "${state.examNames[exam] ?: exam}: ${result?.let { resultText(it) } ?: stringResource(R.string.part_result_pending)}$origin"
        }
    }
    RecordSection.SURVEY -> listOfNotNull(
        stringResource(R.string.part_survey_answered, r.surveyAnswers.count { it.value.isNotEmpty() }, state.surveyTotal.coerceAtLeast(r.surveyAnswers.size)),
        state.surveyScore?.let { (points, max) -> stringResource(R.string.part_survey_score, points, max) },
    )
    // Vacío = falta: se ofrece «Editar» para copiar el puntaje de la ficha impresa.
    RecordSection.GROUP_TEST -> listOfNotNull(
        r.groupTest?.let { g ->
            val max = state.groupTestMax ?: 20
            stringResource(
                R.string.part_group_test,
                g.pre?.let { "$it/$max" } ?: "—",
                g.post?.let { "$it/$max" } ?: "—",
            )
        },
    )
    RecordSection.OBSERVATION -> listOfNotNull(
        r.observationText,
        r.audio?.let { stringResource(R.string.part_audio, it.durationMs / 1000) },
        r.transcription?.let { stringResource(R.string.part_transcription, it) },
    ).ifEmpty { listOf(stringResource(R.string.part_no_observation)) }
}
