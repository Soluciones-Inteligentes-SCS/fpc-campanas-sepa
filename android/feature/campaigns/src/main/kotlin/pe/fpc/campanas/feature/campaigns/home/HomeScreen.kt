package pe.fpc.campanas.feature.campaigns.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.designsystem.component.CampanasBottomSheet
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.ContextChip
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.FieldActionHeight
import pe.fpc.campanas.core.designsystem.component.HorizontalLine
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.Item
import pe.fpc.campanas.core.designsystem.component.LinkButton
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.core.ui.formatAgo
import pe.fpc.campanas.feature.campaigns.R

@Composable
fun HomeRoot(
    snackbarHostState: SnackbarHostState,
    onStartRegistration: (activityId: String, recordId: String?) -> Unit,
    onOpenRecord: (recordId: String) -> Unit,
    onOpenParticipants: () -> Unit,
    onOpenDaySummary: () -> Unit,
    modifier: Modifier = Modifier,
    viewModel: HomeViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val resources = LocalResources.current
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is HomeEvent.StartRegistration -> onStartRegistration(event.activityId, event.recordId)
            is HomeEvent.OpenRecord -> onOpenRecord(event.recordId)
            HomeEvent.OpenParticipants -> onOpenParticipants()
        }
    }
    LaunchedEffect(state.message) {
        val message = state.message ?: return@LaunchedEffect
        viewModel.onAction(HomeAction.OnMessageShown)
        snackbarHostState.showSnackbar(message.asString(resources))
    }
    HomeScreen(state = state, onAction = viewModel::onAction, onOpenDaySummary = onOpenDaySummary, modifier = modifier)
}

@Composable
fun HomeScreen(
    state: HomeState,
    onAction: (HomeAction) -> Unit,
    onOpenDaySummary: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier.fillMaxSize()) {
        Column(
            verticalArrangement = Arrangement.spacedBy(spacing.lg),
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = spacing.page, vertical = spacing.xxl),
        ) {
            Text(
                text = stringResource(R.string.home_title),
                style = CampanasTheme.typography.titleMedium,
                color = c.heading,
            )
            when {
                state.loading -> Unit
                state.neverSynced -> EmptyState(
                    title = stringResource(R.string.home_first_title),
                    body = stringResource(R.string.home_first_body),
                    action = stringResource(if (state.syncing) R.string.home_downloading else R.string.home_download),
                    onAction = { onAction(HomeAction.OnDownload) },
                )
                state.contextTitle != null -> ContextChip(
                    title = state.contextTitle,
                    detail = state.contextDetail.orEmpty(),
                    actionLabel = stringResource(R.string.home_change),
                    onClick = { onAction(HomeAction.OnOpenPicker) },
                    warning = if (state.contextOutOfDate) stringResource(R.string.home_out_of_date) else null,
                )
                state.needsChoice -> ContextChip(
                    title = stringResource(R.string.home_choose_title),
                    detail = stringResource(R.string.home_choose_detail, state.todayOptions.size),
                    actionLabel = stringResource(R.string.home_choose),
                    onClick = { onAction(HomeAction.OnOpenPicker) },
                )
                else -> EmptyState(
                    title = stringResource(R.string.home_no_activity_title),
                    body = state.nextActivity?.let { stringResource(R.string.home_no_activity_next, it) }
                        ?: stringResource(R.string.home_no_activity_body),
                    action = stringResource(R.string.home_other_activity),
                    onAction = { onAction(HomeAction.OnOpenPicker) },
                )
            }
            // Contador del día: mismo alto siempre, cambia solo el número.
            CampanasCard {
                Text(
                    text = stringResource(R.string.home_today_label),
                    style = CampanasTheme.typography.label,
                    color = c.textSecondary,
                )
                Text(
                    text = pluralStringResource(R.plurals.home_today_count, state.todayCount, state.todayCount),
                    style = CampanasTheme.typography.titleSmall,
                    color = c.heading,
                )
                Text(
                    text = pluralStringResource(R.plurals.home_today_findings, state.todayFindings, state.todayFindings),
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                )
            }
            if (state.drafts.isNotEmpty() || state.missingIds.isNotEmpty()) {
                Text(
                    text = stringResource(R.string.home_unfinished),
                    style = CampanasTheme.typography.label,
                    color = c.textSecondary,
                )
                state.drafts.forEach { draft ->
                    Item(
                        title = draft.name,
                        meta = stringResource(R.string.home_draft_meta, formatAgo(draft.updatedAt)),
                        onClick = { onAction(HomeAction.OnResumeDraft(draft)) },
                    )
                }
                if (state.missingIds.isNotEmpty()) {
                    Item(
                        title = pluralStringResource(R.plurals.home_missing, state.missingIds.size, state.missingIds.size),
                        meta = stringResource(R.string.home_missing_meta),
                        onClick = { onAction(HomeAction.OnOpenMissing) },
                    )
                }
            }
            LinkButton(text = stringResource(R.string.home_day_summary), onClick = onOpenDaySummary)
        }
        Column(Modifier.background(c.surface)) {
            HorizontalLine(color = c.outline)
            PrimaryButton(
                text = stringResource(R.string.home_register),
                onClick = { onAction(HomeAction.OnRegister) },
                enabled = !state.neverSynced && !state.loading,
                leadingIcon = CampanasIcons.Plus,
                modifier = Modifier
                    .padding(horizontal = spacing.page, vertical = spacing.lg)
                    .fillMaxWidth()
                    .heightIn(min = FieldActionHeight),
            )
        }
    }

    if (state.showPicker) ActivityPicker(state, onAction)
}

/** M-11: dónde se registra. Hoy primero; otras fechas plegadas. */
@Composable
private fun ActivityPicker(state: HomeState, onAction: (HomeAction) -> Unit) {
    var showOthers by rememberSaveable { mutableStateOf(state.todayOptions.isEmpty()) }
    val spacing = CampanasTheme.spacing
    CampanasBottomSheet(
        onDismissRequest = { onAction(HomeAction.OnClosePicker) },
        title = stringResource(R.string.home_picker_title),
        description = stringResource(R.string.home_picker_desc),
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(spacing.sm),
            modifier = Modifier.verticalScroll(rememberScrollState()),
        ) {
            if (state.todayOptions.isEmpty()) {
                InlineAlert(text = stringResource(R.string.home_picker_none_today), tone = Tone.Gray)
            }
            state.todayOptions.forEach { ActivityOption(it, onAction) }
            if (state.otherOptions.isNotEmpty()) {
                LinkButton(
                    text = stringResource(if (showOthers) R.string.home_picker_hide_others else R.string.home_picker_others),
                    onClick = { showOthers = !showOthers },
                )
                if (showOthers) state.otherOptions.forEach { ActivityOption(it, onAction) }
            }
        }
    }
}

@Composable
private fun ActivityOption(option: ActivityOptionUi, onAction: (HomeAction) -> Unit) {
    val c = CampanasTheme.colors
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(CampanasTheme.shapes.item)
            .background(if (option.selected) c.surfaceSunken else c.surface)
            .border(
                if (option.selected) CampanasTheme.sizes.borderThick else CampanasTheme.sizes.borderThin,
                if (option.selected) c.inverseSurface else c.outline,
                CampanasTheme.shapes.item,
            )
            .clickable(role = Role.Button) { onAction(HomeAction.OnChoose(option.activityId)) }
            .heightIn(min = 72.dp)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Text(text = option.campaign, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = option.label,
                style = CampanasTheme.typography.value.copy(fontWeight = FontWeight.SemiBold),
                color = c.text,
                modifier = Modifier.weight(1f),
            )
            Text(text = option.dates, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
        }
        option.facility?.let { Text(text = it, style = CampanasTheme.typography.bodySmall, color = c.textSecondary) }
        if (option.includes.isNotBlank()) {
            Text(text = option.includes, style = CampanasTheme.typography.bodySmall, color = c.text, modifier = Modifier.padding(top = 2.dp))
        }
    }
}
