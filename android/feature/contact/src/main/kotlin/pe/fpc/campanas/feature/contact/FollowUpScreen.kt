package pe.fpc.campanas.feature.contact

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.FilterPill
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.ScreenHeader
import pe.fpc.campanas.core.designsystem.component.SmallButton
import pe.fpc.campanas.core.designsystem.component.Status
import pe.fpc.campanas.core.designsystem.component.SwitchRow
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.model.FindingStage
import pe.fpc.campanas.core.model.ScreeningResult
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.core.ui.formatAgo
import pe.fpc.campanas.core.ui.formatShortDate

@Composable
fun FollowUpRoot(
    onOpen: (recordId: String) -> Unit,
    onEditContact: (recordId: String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: FollowUpViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is FollowUpEvent.Open -> onOpen(event.recordId)
            is FollowUpEvent.EditContact -> onEditContact(event.recordId)
        }
    }
    FollowUpScreen(state = state, onAction = viewModel::onAction, modifier = modifier)
}

@Composable
private fun stageLabel(stage: FindingStage): String = stringResource(
    when (stage) {
        FindingStage.IN_REVIEW -> R.string.fu_stage_in_review
        FindingStage.SENT -> R.string.fu_stage_sent
        FindingStage.CONTACTED -> R.string.fu_stage_contacted
        FindingStage.ACTIVE -> R.string.fu_stage_active
        FindingStage.NOT_ENROLLED -> R.string.fu_stage_not_enrolled
    },
)

private fun stageTone(stage: FindingStage): Tone = when (stage) {
    FindingStage.IN_REVIEW -> Tone.Gray
    FindingStage.SENT -> Tone.Blue
    FindingStage.CONTACTED -> Tone.Indigo
    FindingStage.ACTIVE -> Tone.Green
    FindingStage.NOT_ENROLLED -> Tone.Amber
}

@Composable
private fun closureText(reason: String): String = stringResource(
    when (reason) {
        "UNREACHABLE" -> R.string.fu_closure_unreachable
        "DECLINED" -> R.string.fu_closure_refused
        "INVALID_DATA" -> R.string.fu_closure_invalid_data
        "NOT_ELIGIBLE" -> R.string.fu_closure_not_eligible
        "ORIENTATION_ONLY" -> R.string.fu_closure_orientation
        "DO_NOT_CONTACT" -> R.string.fu_closure_do_not_contact
        "REFERRED_ELSEWHERE" -> R.string.fu_closure_already
        else -> R.string.fu_closure_other
    },
)

@Composable
fun FollowUpScreen(state: FollowUpState, onAction: (FollowUpAction) -> Unit, modifier: Modifier = Modifier) {
    val spacing = CampanasTheme.spacing
    val c = CampanasTheme.colors
    Column(modifier = modifier.fillMaxSize()) {
        ScreenHeader(
            title = stringResource(R.string.fu_title),
            subtitle = state.rosterAt?.let { stringResource(R.string.fu_updated, formatAgo(it)) }
                ?: stringResource(R.string.fu_subtitle),
        )
        LazyColumn(
            contentPadding = PaddingValues(vertical = spacing.lg),
            verticalArrangement = Arrangement.spacedBy(spacing.sm),
            modifier = Modifier.fillMaxSize(),
        ) {
            item(key = "stages") {
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(spacing.sm),
                    contentPadding = PaddingValues(horizontal = spacing.page),
                ) {
                    items(FindingStage.entries, key = { it.name }) { stage ->
                        FilterPill(
                            text = stageLabel(stage),
                            count = state.counts[stage] ?: 0,
                            selected = state.stage == stage,
                            onClick = { onAction(FollowUpAction.OnStage(stage)) },
                        )
                    }
                }
            }
            item(key = "all") {
                SwitchRow(
                    title = stringResource(R.string.fu_show_all),
                    checked = state.showAll,
                    onCheckedChange = { onAction(FollowUpAction.OnToggleAll) },
                    modifier = Modifier.padding(horizontal = spacing.page),
                )
            }
            if (state.items.isEmpty() && !state.loading) {
                item(key = "empty") {
                    EmptyState(
                        title = stringResource(R.string.fu_empty_title),
                        body = stringResource(R.string.fu_empty_body),
                        modifier = Modifier.padding(horizontal = spacing.page),
                    )
                }
            }
            items(state.items, key = { it.recordId }) { item ->
                CampanasCard(
                    onClick = { onAction(FollowUpAction.OnOpen(item.recordId)) },
                    modifier = Modifier.padding(horizontal = spacing.page),
                ) {
                    Text(text = item.name, style = CampanasTheme.typography.value, color = c.text)
                    Text(text = item.meta, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
                    item.rows.forEach { row ->
                        Column(Modifier.padding(top = spacing.sm)) {
                            Text(
                                text = "${row.exam} · ${stringResource(if (row.result == ScreeningResult.POSITIVE) R.string.fu_positive else R.string.fu_suspected)}",
                                style = CampanasTheme.typography.bodyMedium,
                                color = c.text,
                            )
                            Status(
                                text = listOfNotNull(stageLabel(row.stage), row.stageAt?.let(::formatShortDate)).joinToString(" · "),
                                tone = stageTone(row.stage),
                                modifier = Modifier.padding(top = 2.dp),
                            )
                            if (row.stage == FindingStage.NOT_ENROLLED && row.closureReason != null) {
                                Text(text = closureText(row.closureReason), style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
                            }
                        }
                    }
                    item.unreachableAttempts?.let { attempts ->
                        InlineAlert(
                            text = stringResource(R.string.fu_unreachable, attempts),
                            tone = Tone.Amber,
                            modifier = Modifier.padding(top = spacing.md),
                        )
                        SmallButton(
                            text = stringResource(R.string.fu_check_phone),
                            onClick = { onAction(FollowUpAction.OnCheckPhone(item.recordId)) },
                            filled = true,
                            modifier = Modifier.padding(top = spacing.sm),
                        )
                    }
                }
            }
        }
    }
}
