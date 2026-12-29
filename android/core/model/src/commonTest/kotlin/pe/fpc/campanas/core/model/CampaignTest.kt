package pe.fpc.campanas.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class CampaignTest {

    private fun campaign(
        interventions: Set<Intervention> = setOf(Intervention.SCREENING),
        form: Form = Form.ADULT,
        screenings: Map<String, List<String>> = emptyMap(),
        freeText: Map<String, String> = emptyMap(),
        surveys: List<String> = emptyList(),
    ) = Campaign(
        id = "CAM-1", name = "Prueba", type = "Campaña de salud", form = form,
        costCenter = CostCenter("804", "ASPERSUD"),
        territory = Territory("Lima", "Lima", "SJL", null),
        interventions = interventions, screenings = screenings,
        freeTextScreenings = freeText, surveyIds = surveys,
    )

    @Test
    fun surveyOnlyWhenAwarenessWithoutScreening() {
        assertTrue(campaign(interventions = setOf(Intervention.AWARENESS), surveys = listOf("ENC-1")).isSurveyOnly)
        assertFalse(campaign(surveys = listOf("ENC-1")).isSurveyOnly)
    }

    @Test
    fun cancerTypesIgnoreBlankFreeText() {
        val c = campaign(screenings = mapOf("MAMA" to listOf("X")), freeText = mapOf("PIEL" to " ", "COLON" to "FIT"))
        assertEquals(setOf("MAMA", "COLON"), c.cancerTypeIds)
    }

    @Test
    fun usageCountsCampaignsPerTypeInCatalogOrder() {
        val catalog = listOf(
            CancerType("MAMA", "Mama", null, emptyList()),
            CancerType("CUELLO", "Cuello uterino", null, emptyList()),
            CancerType("PIEL", "Piel", null, emptyList()),
        )
        val campaigns = listOf(
            campaign(screenings = mapOf("CUELLO" to emptyList(), "MAMA" to emptyList())),
            campaign(screenings = mapOf("MAMA" to emptyList())),
        )
        val usage = cancerTypeUsage(campaigns, catalog).map { it.first.id to it.second }
        assertEquals(listOf("MAMA" to 2, "CUELLO" to 1), usage)
    }
}
