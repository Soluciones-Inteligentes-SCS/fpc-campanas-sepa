package pe.fpc.campanas.feature.campaigns.sync

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.collections.immutable.persistentListOf
import org.koin.compose.viewmodel.koinViewModel
import pe.fpc.campanas.core.data.repository.SyncStatus
import pe.fpc.campanas.core.designsystem.component.CampanasBottomSheet
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.CampanasIconButton
import pe.fpc.campanas.core.designsystem.component.CampanasSnackbarHost
import pe.fpc.campanas.core.designsystem.component.FieldActionHeight
import pe.fpc.campanas.core.designsystem.component.FilterPill
import pe.fpc.campanas.core.designsystem.component.HorizontalLine
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.Item
import pe.fpc.campanas.core.designsystem.component.LinkButton
import pe.fpc.campanas.core.designsystem.component.OutlineButton
import pe.fpc.campanas.core.designsystem.component.PrimaryButton
import pe.fpc.campanas.core.designsystem.component.QuietButton
import pe.fpc.campanas.core.designsystem.component.SmallButton
import pe.fpc.campanas.core.designsystem.component.StatTile
import pe.fpc.campanas.core.designsystem.icon.CampanasIcons
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.ui.formatAgo
import pe.fpc.campanas.core.ui.formatTime
import pe.fpc.campanas.feature.campaigns.R

/** Pantalla apilada con «Volver», cuerpo desplazable y una acción fija opcional al pie. */
@Composable
private fun StackScaffold(
    title: String,
    onBack: () -> Unit,
    snackbar: SnackbarHostState? = null,
    bottom: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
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
                .padding(spacing.xs),
        ) {
            CampanasIconButton(icon = CampanasIcons.ChevronLeft, contentDescription = stringResource(R.string.camp_back), onClick = onBack)
            Text(text = title, style = CampanasTheme.typography.titleSmall, color = c.heading, modifier = Modifier.semantics { heading() })
        }
        HorizontalLine(color = c.outline)
        Column(
            verticalArrangement = Arrangement.spacedBy(spacing.md),
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = spacing.page, vertical = spacing.xxl),
            content = content,
        )
        snackbar?.let { CampanasSnackbarHost(it) }
        if (bottom != null) {
            Column(Modifier.background(c.surface)) {
                HorizontalLine(color = c.outline)
                Column(Modifier.padding(horizontal = spacing.page, vertical = spacing.lg)) { bottom() }
            }
        }
    }
}

@Composable
fun syncLabel(status: SyncStatus): Pair<String, Tone> = when {
    status.sessionExpired -> stringResource(R.string.sync_session_expired) to Tone.Red
    status.problems > 0 -> pluralStringResource(R.plurals.sync_problems, status.problems, status.problems) to Tone.Red
    !status.online && status.pending > 0 -> stringResource(R.string.sync_offline_pending, status.pending) to Tone.Amber
    !status.online -> stringResource(R.string.sync_offline) to Tone.Amber
    status.syncing -> stringResource(R.string.sync_sending) to Tone.Blue
    status.pending > 0 -> pluralStringResource(R.plurals.sync_pending, status.pending, status.pending) to Tone.Amber
    else -> stringResource(R.string.sync_all_sent) to Tone.Green
}

/** Estado general en una línea grande, con la hora del último envío correcto. */
@Composable
private fun StatusHeadline(status: SyncStatus) {
    val c = CampanasTheme.colors
    val (title, tone) = syncLabel(status)
    CampanasCard(color = CampanasTheme.tones[tone].soft, borderColor = CampanasTheme.tones[tone].ring) {
        Text(text = title, style = CampanasTheme.typography.titleSmall, color = CampanasTheme.tones[tone].content)
        Text(
            text = when {
                status.pending > 0 && !status.online -> stringResource(R.string.sync_auto_when_signal)
                else -> status.lastPushAt?.let { stringResource(R.string.sync_last_push, formatTime(it)) }
                    ?: stringResource(R.string.sync_never)
            },
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
        )
    }
}

@Composable
internal fun problemText(code: String?, conflict: Boolean): String = stringResource(
    when {
        conflict -> R.string.sync_err_conflict
        code == "DUPLICATE_DOCUMENT" -> R.string.sync_err_duplicate
        code == "INVALID_PHONE" -> R.string.sync_err_phone
        code == "INVALID_DOCUMENT" -> R.string.sync_err_document
        code == "SECTION_LOCKED" || code == "FINDING_ALREADY_SENT" -> R.string.sync_err_locked
        else -> R.string.sync_err_generic
    },
)

@Composable
fun SyncRoot(onBack: () -> Unit, onOpenRecord: (String) -> Unit, viewModel: SyncViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbar = androidx.compose.runtime.remember { SnackbarHostState() }
    val resources = LocalResources.current
    LaunchedEffect(state.message) {
        val message = state.message ?: return@LaunchedEffect
        viewModel.onMessageShown()
        snackbar.showSnackbar(message.asString(resources))
    }
    var showPending by rememberSaveable { mutableStateOf(false) }
    val status = state.status
    StackScaffold(
        title = stringResource(R.string.sync_title),
        onBack = onBack,
        snackbar = snackbar,
        bottom = when {
            status.sessionExpired -> {
                { PrimaryButton(stringResource(R.string.sync_relogin), onClick = viewModel::relogin, modifier = Modifier.fillMaxWidth().heightIn(min = FieldActionHeight)) }
            }
            status.pending + status.problems > 0 && status.online -> {
                {
                    PrimaryButton(
                        text = stringResource(R.string.sync_send_now),
                        onClick = viewModel::sendNow,
                        loading = status.syncing,
                        modifier = Modifier.fillMaxWidth().heightIn(min = FieldActionHeight),
                    )
                }
            }
            else -> null
        },
    ) {
        StatusHeadline(status)
        if (state.stale) InlineAlert(text = stringResource(R.string.sync_stale), tone = Tone.Amber)
        if (state.problems.isNotEmpty()) {
            Text(stringResource(R.string.sync_with_problems), style = CampanasTheme.typography.label, color = CampanasTheme.colors.textSecondary)
            state.problems.forEach { p ->
                Item(
                    title = p.name.ifBlank { "—" },
                    body = problemText(p.code, p.conflict),
                    onClick = { onOpenRecord(p.recordId) },
                    actions = {
                        SmallButton(text = stringResource(R.string.sync_open), onClick = { onOpenRecord(p.recordId) })
                        if (!p.conflict) SmallButton(text = stringResource(R.string.sync_retry), onClick = { viewModel.retry(p.recordId) })
                    },
                )
            }
        }
        if (state.pending.isNotEmpty()) {
            LinkButton(
                text = pluralStringResource(
                    if (showPending) R.plurals.sync_hide_pending else R.plurals.sync_show_pending,
                    state.pending.size,
                    state.pending.size,
                ),
                onClick = { showPending = !showPending },
            )
            if (showPending) state.pending.forEach { p -> Item(title = p.name.ifBlank { "—" }, onClick = { onOpenRecord(p.recordId) }) }
        }
    }
}

@Composable
fun DaySummaryRoot(onBack: () -> Unit, onOpenRecord: (String) -> Unit, viewModel: DaySummaryViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val gap = CampanasTheme.spacing.sm
    StackScaffold(
        title = stringResource(R.string.day_title),
        onBack = onBack,
        bottom = if (state.status.pending > 0 && state.status.online) {
            {
                PrimaryButton(
                    text = stringResource(R.string.sync_send_now),
                    onClick = viewModel::sendNow,
                    loading = state.status.syncing,
                    modifier = Modifier.fillMaxWidth().heightIn(min = FieldActionHeight),
                )
            }
        } else {
            null
        },
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
            persistentListOf(R.string.day_today, R.string.day_yesterday, R.string.day_before).forEachIndexed { index, label ->
                FilterPill(text = stringResource(label), selected = state.daysAgo == index, onClick = { viewModel.selectDay(index) })
            }
        }
        StatusHeadline(state.status)
        Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
            StatTile(stringResource(R.string.day_registered), state.registered.toString(), modifier = Modifier.weight(1f))
            StatTile(stringResource(R.string.day_findings), state.findings.toString(), modifier = Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
            StatTile(stringResource(R.string.day_refused), state.refused.toString(), modifier = Modifier.weight(1f))
            StatTile(stringResource(R.string.day_missing), state.withMissing.size.toString(), modifier = Modifier.weight(1f))
        }
        if (state.failed.isNotEmpty() || state.withMissing.isNotEmpty()) {
            Text(stringResource(R.string.day_to_do), style = CampanasTheme.typography.label, color = CampanasTheme.colors.textSecondary)
            state.failed.forEach { Item(title = it.name, meta = stringResource(R.string.day_failed), onClick = { onOpenRecord(it.recordId) }) }
            state.withMissing.forEach { Item(title = it.name, meta = stringResource(R.string.day_has_missing), onClick = { onOpenRecord(it.recordId) }) }
        }
    }
}

@Composable
fun AccountRoot(onBack: () -> Unit, viewModel: AccountViewModel = koinViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbar = androidx.compose.runtime.remember { SnackbarHostState() }
    val resources = LocalResources.current
    val context = LocalContext.current
    LaunchedEffect(state.message) {
        val message = state.message ?: return@LaunchedEffect
        viewModel.onMessageShown()
        snackbar.showSnackbar(message.asString(resources))
    }
    val version = androidx.compose.runtime.remember {
        runCatching { context.packageManager.getPackageInfo(context.packageName, 0).versionName }.getOrNull().orEmpty()
    }
    val c = CampanasTheme.colors
    val status = state.status
    val r = state.readiness
    StackScaffold(
        title = stringResource(R.string.account_title),
        onBack = onBack,
        snackbar = snackbar,
        bottom = {
            PrimaryButton(
                text = stringResource(R.string.account_update_all),
                onClick = viewModel::updateAll,
                loading = state.updating,
                enabled = status.online,
                modifier = Modifier.fillMaxWidth().heightIn(min = FieldActionHeight),
            )
        },
    ) {
        state.user?.let { user ->
            Column {
                Text(text = user.name, style = CampanasTheme.typography.titleSmall, color = c.heading)
                Text(text = user.email, style = CampanasTheme.typography.bodySmall, color = c.textSecondary)
            }
        }
        if (status.sessionExpired) {
            InlineAlert(text = stringResource(R.string.sync_session_expired_body), tone = Tone.Red)
        }
        Text(stringResource(R.string.account_ready_title), style = CampanasTheme.typography.label, color = c.textSecondary)
        CampanasCard {
            ReadyRow(stringResource(R.string.account_ready_campaigns, r.campaigns), r.campaigns > 0, status.lastCatalogAt?.let(::formatAgo))
            ReadyRow(stringResource(R.string.account_ready_activities, r.nextActivities), r.nextActivities > 0, null)
            ReadyRow(stringResource(R.string.account_ready_roster, r.participants), status.lastRosterAt != null, status.lastRosterAt?.let(::formatAgo))
            ReadyRow(stringResource(R.string.account_ready_surveys, r.surveys), true, null)
            ReadyRow(stringResource(R.string.account_ready_consent, r.consentTemplates), r.consentTemplates > 0, null)
            ReadyRow(
                if (r.pending == 0) stringResource(R.string.account_ready_nothing_pending) else pluralStringResource(R.plurals.sync_pending, r.pending, r.pending),
                r.pending == 0,
                status.lastPushAt?.let(::formatAgo),
            )
        }
        Text(
            text = stringResource(R.string.account_storage, state.freeMb) + " · " + stringResource(R.string.account_version, version),
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
        )
        OutlineButton(
            text = stringResource(R.string.account_logout),
            onClick = { viewModel.askLogout(true) },
            modifier = Modifier.fillMaxWidth().padding(top = CampanasTheme.spacing.lg),
        )
    }
    if (state.confirmLogout) {
        CampanasBottomSheet(
            onDismissRequest = { viewModel.askLogout(false) },
            title = stringResource(R.string.account_logout_title),
            description = stringResource(R.string.account_logout_desc),
        ) {
            val pending = status.pending + status.problems
            if (pending > 0) {
                InlineAlert(
                    text = pluralStringResource(R.plurals.account_logout_pending, pending, pending),
                    tone = Tone.Amber,
                    modifier = Modifier.padding(bottom = CampanasTheme.spacing.lg),
                )
            }
            PrimaryButton(text = stringResource(R.string.account_logout), onClick = viewModel::logout, modifier = Modifier.fillMaxWidth())
            QuietButton(
                text = stringResource(R.string.account_cancel),
                onClick = { viewModel.askLogout(false) },
                modifier = Modifier.fillMaxWidth().padding(top = CampanasTheme.spacing.sm),
            )
        }
    }
}

@Composable
private fun ReadyRow(text: String, ok: Boolean, aside: String?) {
    val c = CampanasTheme.colors
    val tone = CampanasTheme.tones[if (ok) Tone.Green else Tone.Amber]
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 40.dp),
    ) {
        Icon(
            if (ok) CampanasIcons.Check else CampanasIcons.Alert,
            contentDescription = null,
            tint = tone.content,
            modifier = Modifier.size(18.dp),
        )
        Text(text = text, style = CampanasTheme.typography.bodyMedium, color = c.text, modifier = Modifier.weight(1f))
        aside?.let { Text(text = it, style = CampanasTheme.typography.bodySmall, color = c.textSecondary) }
    }
}
