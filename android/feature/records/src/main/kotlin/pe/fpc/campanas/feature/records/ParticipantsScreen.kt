package pe.fpc.campanas.feature.records

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.CampanasTextField
import pe.fpc.campanas.core.designsystem.component.Chip
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.FilterPill
import pe.fpc.campanas.core.designsystem.component.Hint
import pe.fpc.campanas.core.designsystem.component.ParticipantRow
import pe.fpc.campanas.core.designsystem.component.ScreenHeader
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.core.ui.formatAgo

@Composable
fun ParticipantsRoot(
    onOpen: (recordId: String) -> Unit,
    onRegister: (activityId: String, documentType: String, document: String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: ParticipantsViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is ParticipantsEvent.Open -> onOpen(event.recordId)
            is ParticipantsEvent.Register -> onRegister(event.activityId, event.documentType, event.document)
        }
    }
    ParticipantsScreen(state = state, query = viewModel.query, onAction = viewModel::onAction, modifier = modifier)
}

@Composable
private fun filterLabel(filter: ParticipantFilter): String = stringResource(
    when (filter) {
        ParticipantFilter.ALL -> R.string.part_filter_all
        ParticipantFilter.MINE -> R.string.part_filter_mine
        ParticipantFilter.TODAY -> R.string.part_filter_today
        ParticipantFilter.MISSING -> R.string.part_filter_missing
        ParticipantFilter.PENDING_RESULTS -> R.string.part_filter_results
        ParticipantFilter.FINDING -> R.string.part_filter_finding
    },
)

@Composable
fun ParticipantsScreen(
    state: ParticipantsState,
    query: TextFieldState,
    onAction: (ParticipantsAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier.fillMaxSize()) {
        ScreenHeader(
            title = stringResource(R.string.part_title),
            subtitle = listOfNotNull(
                stringResource(R.string.part_count, state.total),
                state.rosterAt?.let { stringResource(R.string.part_roster_at, formatAgo(it)) },
            ).joinToString(" · "),
        )
        Column(
            Modifier
                .background(CampanasTheme.colors.surface)
                .padding(bottom = spacing.md),
        ) {
            CampanasTextField(
                state = query,
                label = null,
                placeholder = stringResource(R.string.part_search),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                modifier = Modifier.padding(horizontal = spacing.page),
            )
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(spacing.sm),
                contentPadding = PaddingValues(horizontal = spacing.page),
                modifier = Modifier.padding(top = spacing.md),
            ) {
                items(ParticipantFilter.entries, key = { it.name }) { filter ->
                    FilterPill(
                        text = filterLabel(filter),
                        selected = state.filter == filter,
                        onClick = { onAction(ParticipantsAction.OnFilter(filter)) },
                    )
                }
            }
            if (state.campaigns.size > 2) {
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(spacing.sm),
                    contentPadding = PaddingValues(horizontal = spacing.page),
                    modifier = Modifier.padding(top = spacing.sm),
                ) {
                    items(state.campaigns, key = { it.id ?: "all" }) { option ->
                        FilterPill(
                            text = option.id?.let { option.name } ?: stringResource(R.string.part_all_campaigns),
                            selected = state.campaignId == option.id,
                            onClick = { onAction(ParticipantsAction.OnCampaign(option.id)) },
                        )
                    }
                }
            }
        }
        LazyColumn(
            contentPadding = PaddingValues(horizontal = spacing.page, vertical = spacing.lg),
            verticalArrangement = Arrangement.spacedBy(spacing.sm),
            modifier = Modifier.fillMaxSize(),
        ) {
            if (state.notFoundDocument != null) {
                item(key = "notfound") {
                    EmptyState(
                        title = stringResource(R.string.part_not_found_title, state.notFoundDocument),
                        body = stringResource(if (state.canRegister) R.string.part_not_found_body else R.string.part_not_found_no_context),
                        action = if (state.canRegister) stringResource(R.string.part_register_this) else null,
                        onAction = { onAction(ParticipantsAction.OnRegisterNotFound) },
                    )
                }
            } else if (state.items.isEmpty() && !state.loading) {
                item(key = "empty") {
                    EmptyState(
                        title = stringResource(R.string.part_empty_title),
                        body = stringResource(R.string.part_empty_body),
                    )
                }
            }
            items(state.items, key = { it.id }) { p ->
                ParticipantRow(
                    name = p.name,
                    meta = p.meta,
                    detail = p.detail.ifBlank { null },
                    onClick = { onAction(ParticipantsAction.OnOpen(p.id)) },
                    tags = participantTags(p),
                )
            }
            if (state.items.size > 20) {
                item(key = "footer") {
                    Hint(stringResource(R.string.part_footer, state.items.size), modifier = Modifier.fillMaxWidth())
                }
            }
        }
    }
}

private fun participantTags(p: ParticipantUi): (@Composable () -> Unit)? {
    if (!p.hasFinding && !p.missingPhone && !p.unsent && !p.problem && !p.refused && p.missingCount == 0) return null
    return {
        when {
            p.problem -> Chip(stringResource(R.string.part_tag_problem), tone = Tone.Red)
            p.hasFinding -> Chip(stringResource(R.string.part_tag_finding), tone = Tone.Red)
            p.refused -> Chip(stringResource(R.string.part_tag_refused), tone = Tone.Gray)
        }
        when {
            p.missingPhone -> Chip(stringResource(R.string.part_tag_no_phone), tone = Tone.Amber)
            p.missingCount > 0 -> Chip(stringResource(R.string.part_tag_missing), tone = Tone.Amber)
        }
        if (p.unsent && !p.problem) Chip(stringResource(R.string.part_tag_unsent), tone = Tone.Blue)
    }
}
