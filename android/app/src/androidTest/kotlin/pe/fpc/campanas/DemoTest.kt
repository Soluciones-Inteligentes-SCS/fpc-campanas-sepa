package pe.fpc.campanas

import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ActivityScenario
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.koin.core.component.KoinComponent
import org.koin.core.component.get
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.di.BackendConfig
import pe.fpc.campanas.core.data.di.MockCredentials
import pe.fpc.campanas.core.data.repository.AuthRepository
import pe.fpc.campanas.core.data.repository.CampaignRepository
import pe.fpc.campanas.core.data.repository.SyncRepository
import pe.fpc.campanas.core.data.repository.WorkdayRepository
import pe.fpc.campanas.core.database.dao.WorkdayDao
import pe.fpc.campanas.core.database.entity.WorkdayEntity

/** Solo con -PcampanasDemo=true y conexión. Nunca inicia sesión en el backend real. */
class DemoTest : KoinComponent {
    @get:Rule val compose = createEmptyComposeRule()

    @Test
    fun demoSyncAndTabs() {
        assumeTrue(get<BackendConfig>().isMock)
        runBlocking {
            val auth = get<AuthRepository>()
            assertTrue(auth.login("demo@fpc.org.pe", MockCredentials.PASSWORD, MockCredentials.CODE) is Result.Success)
            auth.createPin("2580")
            val sync = get<SyncRepository>()
            assertTrue(sync.syncAll() is Result.Success)
            val campaigns = get<CampaignRepository>().campaigns.first()
            assertTrue(campaigns.any { it.activities.size > 1 })
            assertTrue(campaigns.all { it.activities.all { a -> a.startDate.isNotBlank() } })
            val day = checkNotNull(get<WorkdayRepository>().today())
            val dao = get<WorkdayDao>()
            dao.upsert(WorkdayEntity(day.id, day.userId, day.openedAt.toEpochMilliseconds(), null, "PENDING"))
            // Sin Activity ni AppViewModel, solo WorkManager puede subir la jornada.
            sync.requestPush()
            withTimeout(30_000) {
                while (dao.pendingUpload().any { it.id == day.id }) delay(200)
            }
        }
        ActivityScenario.launch(MainActivity::class.java).use {
            for (label in listOf("Hoy", "Campañas", "Participantes", "Seguimiento", "Hoy")) {
                val tab = hasText(label) and SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab)
                compose.waitUntil(10_000) {
                    runCatching { compose.onAllNodes(tab).fetchSemanticsNodes().size == 1 }.getOrDefault(false)
                }
                compose.onNode(tab).performClick().assertIsSelected()
            }
        }
    }
}
