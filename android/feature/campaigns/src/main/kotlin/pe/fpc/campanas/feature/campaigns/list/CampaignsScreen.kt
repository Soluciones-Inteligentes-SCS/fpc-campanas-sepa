package pe.fpc.campanas.feature.campaigns.list

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.CampanasIconButton
import pe.fpc.campanas.core.designsystem.component.Chip
import pe.fpc.campanas.core.designsystem.component.EmptyState
import pe.fpc.campanas.core.designsystem.component.HorizontalLine
import pe.fpc.campanas.core.designsystem.component.LinkButton
import pe.fpc.campanas.core.designsystem.component.MetaTag
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.component.ScreenHeader
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.CancerTypeColors
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.ui.ObserveAsEvents
import pe.fpc.campanas.core.ui.formatAgo
import pe.fpc.campanas.feature.campaigns.R

@Composable
fun CampaignsRoot(
    onOpen: (campaignId: String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: CampaignsViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    CampaignsScreen(state = state, onOpen = onOpen, modifier = modifier)
}

@Composable
fun CampaignsScreen(state: CampaignsState, onOpen: (String) -> Unit, modifier: Modifier = Modifier) {
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier.fillMaxSize()) {
        ScreenHeader(
            title = stringResource(R.string.camp_title),
            subtitle = state.lastSyncAt?.let { stringResource(R.string.camp_updated, formatAgo(it)) },
        )
        LazyColumn(
            contentPadding = PaddingValues(horizontal = spacing.page, vertical = spacing.xxl),
            verticalArrangement = Arrangement.spacedBy(spacing.md),
            modifier = Modifier.fillMaxSize(),
        ) {
            if (!state.loading && state.current.isEmpty() && state.upcoming.isEmpty()) {
                item(key = "empty") {
                    EmptyState(title = stringResource(R.string.camp_empty_title), body = stringResource(R.string.camp_empty_body))
                }
            }
            if (state.current.isNotEmpty()) {
                item(key = "current") { GroupTitle(stringResource(R.string.camp_current)) }
                items(state.current, key = { it.id }) { CampaignCard(it, onOpen) }
            }
            if (state.upcoming.isNotEmpty()) {
                item(key = "upcoming") { GroupTitle(stringResource(R.string.camp_upcoming)) }
                items(state.upcoming, key = { "u-" + it.id }) { CampaignCard(it, onOpen) }
            }
        }
    }
}

@Composable
private fun GroupTitle(text: String) {
    Text(
        text = text,
        style = CampanasTheme.typography.label,
        color = CampanasTheme.colors.textSecondary,
        modifier = Modifier.padding(top = CampanasTheme.spacing.sm),
    )
}

@Composable
private fun CampaignCard(card: CampaignCardUi, onOpen: (String) -> Unit) {
    val c = CampanasTheme.colors
    CampanasCard(onClick = { onOpen(card.id) }, modifier = Modifier.fillMaxWidth()) {
        Text(text = card.name, style = CampanasTheme.typography.titleSmall, color = c.heading)
        Text(
            text = listOf(card.type, card.dates, card.region).filter { it.isNotBlank() }.joinToString(" · "),
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
            modifier = Modifier.padding(top = 2.dp),
        )
        Row(
            horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(top = CampanasTheme.spacing.sm),
        ) {
            card.todayActivity?.let { Chip(stringResource(R.string.camp_today, it), tone = Tone.Green) }
            Text(
                text = stringResource(R.string.camp_progress, card.participants, card.mine),
                style = CampanasTheme.typography.bodySmall,
                color = c.textSecondary,
            )
        }
    }
}

@Composable
fun CampaignDetailRoot(
    campaignId: String,
    onBack: () -> Unit,
    onStartRegistration: (activityId: String) -> Unit,
) {
    val viewModel: CampaignDetailViewModel = koinViewModel(key = campaignId) { parametersOf(campaignId) }
    val state by viewModel.state.collectAsStateWithLifecycle()
    ObserveAsEvents(viewModel.events) { event ->
        when (event) {
            is CampaignDetailEvent.StartRegistration -> onStartRegistration(event.activityId)
        }
    }
    CampaignDetailScreen(state = state, onBack = onBack, onRegisterHere = viewModel::onRegisterHere)
}

@Composable
fun CampaignDetailScreen(state: CampaignDetailState, onBack: () -> Unit, onRegisterHere: (String) -> Unit) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    var showConsent by rememberSaveable { mutableStateOf(false) }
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
                .padding(spacing.xs),
        ) {
            CampanasIconButton(icon = CampanasIcons.ChevronLeft, contentDescription = stringResource(R.string.camp_back), onClick = onBack)
            Text(
                text = state.name,
                style = CampanasTheme.typography.titleSmall,
                color = c.heading,
                maxLines = 1,
                modifier = Modifier.semantics { heading() },
            )
        }
        HorizontalLine(color = c.outline)
        LazyColumn(
            contentPadding = PaddingValues(horizontal = spacing.page, vertical = spacing.xxl),
            verticalArrangement = Arrangement.spacedBy(spacing.md),
            modifier = Modifier.weight(1f),
        ) {
            item(key = "header") {
                Column {
                    Text(text = state.type, style = CampanasTheme.typography.bodyMedium, color = c.text)
                    Text(
                        text = listOf(state.costCenter, state.dates).filter { it.isNotBlank() }.joinToString(" · "),
                        style = CampanasTheme.typography.bodySmall,
                        color = c.textSecondary,
                    )
                    state.accessCode?.let { code ->
                        InlineAlert(
                            text = stringResource(R.string.camp_access_code, code),
                            tone = Tone.Blue,
                            modifier = Modifier.padding(top = spacing.md),
                        )
                    }
                }
            }
            item(key = "activities") { Text(stringResource(R.string.camp_activities), style = CampanasTheme.typography.label, color = c.textSecondary) }
            items(state.activities, key = { it.id }) { activity -> ActivityCard(activity, onRegisterHere) }
            state.consentPlain?.let { consent ->
                item(key = "consent") {
                    Column {
                        LinkButton(
                            text = stringResource(if (showConsent) R.string.camp_hide_consent else R.string.camp_show_consent),
                            onClick = { showConsent = !showConsent },
                        )
                        if (showConsent) {
                            CampanasCard { Text(text = consent, style = CampanasTheme.typography.bodyMedium, color = c.text) }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ActivityCard(activity: ActivityUi, onRegisterHere: (String) -> Unit) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    CampanasCard(
        color = if (activity.isToday) CampanasTheme.tones[Tone.Green].soft else c.surface,
        borderColor = if (activity.isToday) CampanasTheme.tones[Tone.Green].ring else c.outline,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(text = activity.label, style = CampanasTheme.typography.value, color = c.heading, modifier = Modifier.weight(1f))
            Text(text = activity.dates, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
        }
        Text(
            text = listOfNotNull(activity.place.ifBlank { null }, activity.facility).joinToString(" · "),
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
        )
        if (!activity.registers) {
            Text(
                text = stringResource(R.string.camp_no_register),
                style = CampanasTheme.typography.bodySmall,
                color = c.textSecondary,
                modifier = Modifier.padding(top = spacing.sm),
            )
            return@CampanasCard
        }
        activity.exams.forEachIndexed { index, (name, type, color) ->
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.padding(top = if (index == 0) spacing.sm else 2.dp),
            ) {
                Box(
                    Modifier
                        .size(8.dp)
                        .background(color?.let { Color(it) } ?: CancerTypeColors.fallbackFor(index), CircleShape),
                )
                Text(text = "$name · $type", style = CampanasTheme.typography.bodySmall, color = c.text)
            }
        }
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(spacing.xs),
            verticalArrangement = Arrangement.spacedBy(spacing.xs),
            modifier = Modifier.padding(top = spacing.sm),
        ) {
            activity.surveys.forEach { MetaTag(it) }
            if (activity.requiresConsent) MetaTag(stringResource(R.string.camp_tag_consent))
            if (activity.hasScreening) {
                MetaTag(stringResource(if (activity.acceptsResults) R.string.camp_tag_results_field else R.string.camp_tag_results_hq))
            }
        }
        Text(
            text = stringResource(R.string.camp_activity_progress, activity.participants, activity.mine, activity.findings),
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
            modifier = Modifier.padding(top = spacing.sm),
        )
        PrimaryButton(
            text = stringResource(if (activity.selected) R.string.camp_register_again else R.string.camp_register_here),
            onClick = { onRegisterHere(activity.id) },
            modifier = Modifier
                .padding(top = spacing.md)
                .fillMaxWidth(),
        )
    }
}
