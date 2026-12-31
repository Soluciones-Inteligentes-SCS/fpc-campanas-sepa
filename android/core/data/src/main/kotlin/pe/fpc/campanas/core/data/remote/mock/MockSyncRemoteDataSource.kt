package pe.fpc.campanas.core.data.remote.mock

import java.time.Instant
import java.time.ZoneId
import kotlin.time.Clock
import kotlinx.coroutines.delay
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.connectivity.ConnectivityObserver
import pe.fpc.campanas.core.data.remote.ActivityDto
import pe.fpc.campanas.core.data.remote.CampaignDto
import pe.fpc.campanas.core.data.remote.CancerTypeDto
import pe.fpc.campanas.core.data.remote.GroupTestDto
import pe.fpc.campanas.core.data.remote.ConsentTemplateDto
import pe.fpc.campanas.core.data.remote.CostCenterDto
import pe.fpc.campanas.core.data.remote.ExamDto
import pe.fpc.campanas.core.data.remote.QuestionDto
import pe.fpc.campanas.core.data.remote.SurveyDto
import pe.fpc.campanas.core.data.remote.SyncRemoteDataSource
import pe.fpc.campanas.core.data.remote.SyncResponseDto

/** `/sync` simulado con los datos de la demo (docs/api.md §Mocks). */
internal class MockSyncRemoteDataSource(
    private val connectivity: ConnectivityObserver,
    private val backend: MockBackend,
    private val clock: Clock = Clock.System,
) : SyncRemoteDataSource {

    override suspend fun pull(since: String?): Result<SyncResponseDto, DataError.Network> {
        delay(MOCK_LATENCY_MS)
        if (!connectivity.isOnlineNow()) return Result.Failure(DataError.Network.NO_INTERNET)
        val now = clock.now()
        val today = Instant.ofEpochMilli(now.toEpochMilliseconds()).atZone(ZoneId.systemDefault()).toLocalDate()
        return Result.Success(
            SyncResponseDto(
                serverTime = now.toString(),
                campaigns = campaigns.map { campaign ->
                    val days = if (campaign.id == "CAM-026") 2 else 1
                    val activities = (1..days).map { day ->
                        val date = today.plusDays(day - 1L).toString()
                        campaign.activity(day, date)
                    }
                    campaign.copy(
                        startDate = activities.first().startDate,
                        endDate = activities.last().endDate,
                        activities = activities,
                    )
                },
                cancerTypes = cancerTypes,
                surveys = surveys,
                consentTemplates = consentTemplates,
                recordStatuses = backend.statuses(),
            ),
        )
    }

    private fun CampaignDto.activity(day: Int, date: String) = ActivityDto(
        id = "$id-$day", day = day, name = "$name · Día $day",
        startDate = date, endDate = date,
        region = region, province = province, district = district, populatedCenter = populatedCenter,
        interventions = interventions, screenings = screenings, surveyIds = surveyIds,
        requiresConsent = form != "AWARENESS", acceptsResults = screenings.isNotEmpty(),
    )

    private fun exam(name: String) = ExamDto(id = name.lowercase().replace(' ', '_'), name = name)

    private val cancerTypes = listOf(
        CancerTypeDto("MAMA", "Mama", "#E30613", listOf(exam("Examen clínico"), exam("Ecografía de mama"), exam("Mamografía"))),
        CancerTypeDto("CUELLO_UTERINO", "Cuello uterino", "#C9552E", listOf(exam("PAP"), exam("Prueba VPH"), exam("IVAA"))),
        CancerTypeDto("INFANTIL", "Infantil", "#D9951B", listOf(exam("Control de crecimiento"), exam("Signos de alarma"))),
        CancerTypeDto("PROSTATA", "Próstata", "#0F6E56", listOf(exam("PSA"), exam("Examen rectal"))),
        CancerTypeDto("COLON", "Colon", "#1D4ED8", listOf(exam("FIT"), exam("gFBOT"))),
        CancerTypeDto("PIEL", "Piel", "#8F8486", listOf(exam("Inspección de lunares"), exam("Dermatoscopia"))),
    )

    private val aspersud = CostCenterDto("804", "ASPERSUD")

    private val campaigns = listOf(
        CampaignDto(
            id = "CAM-026", name = "Prevención Integral 2026", type = "Campaña de salud", form = "ADULT",
            costCenter = aspersud, region = "Lima", province = "Lima", district = "San Juan de Lurigancho",
            interventions = listOf("SCREENING", "AWARENESS"),
            screenings = mapOf("CUELLO_UTERINO" to listOf("pap", "prueba_vph"), "MAMA" to listOf("examen_clínico", "mamografía")),
            surveyIds = listOf("ENC-001"),
        ),
        CampaignDto(
            id = "CAM-021", name = "Tamizaje Mama SJL", type = "Campaña de salud", form = "ADULT",
            costCenter = aspersud, region = "Lima", province = "Lima", district = "San Juan de Lurigancho",
            populatedCenter = "Huáscar",
            interventions = listOf("SCREENING"),
            screenings = mapOf("MAMA" to listOf("ecografía_de_mama", "mamografía")),
        ),
        CampaignDto(
            id = "CAM-020", name = "Charlas Comunitarias", type = "Sensibilización y Charlas", form = "AWARENESS",
            costCenter = CostCenterDto("802", "MSD"), region = "La Libertad", province = "Trujillo",
            district = "La Esperanza",
            interventions = listOf("AWARENESS"),
            surveyIds = listOf("ENC-001", "ENC-002"),
            // Charla con test impreso antes y después: así la demo muestra el test grupal.
            groupTest = GroupTestDto(maxScore = 20),
        ),
        CampaignDto(
            id = "CAM-019", name = "Caravana Sur", type = "Caravanas", form = "CHILD",
            costCenter = aspersud, region = "Tacna", province = "Tacna", district = "Ciudad Nueva",
            interventions = listOf("SCREENING"),
            screenings = mapOf("INFANTIL" to listOf("control_de_crecimiento", "signos_de_alarma")),
            surveyIds = listOf("ENC-002"),
        ),
    )

    private fun single(id: String, text: String, vararg options: String) =
        QuestionDto(id, text, "SINGLE", options.toList())

    private val surveys = listOf(
        SurveyDto(
            "ENC-001", "Sensibilización cáncer de mama",
            listOf(
                single("ENC-001-1", "¿Ha escuchado hablar del cáncer de mama?", "Sí", "No"),
                single("ENC-001-2", "¿Conoce los signos de alarma (nódulo, hundimiento o secreción)?", "Sí", "No", "Algunos"),
                single("ENC-001-3", "¿Se realiza el autoexamen de mamas?", "Sí, cada mes", "A veces", "Nunca"),
                single("ENC-001-4", "Si nota un cambio, ¿acudiría a un establecimiento de salud?", "Sí", "No", "No estoy segura"),
            ),
        ),
        SurveyDto(
            "ENC-002", "Charla de prevención general",
            listOf(
                single("ENC-002-1", "¿Sabe que el cáncer se puede detectar a tiempo?", "Sí", "No"),
                single("ENC-002-2", "¿Participaría en un tamizaje en su comunidad?", "Sí", "No", "Tal vez"),
                single("ENC-002-3", "¿Recomendaría esta charla a un familiar?", "Sí", "No"),
            ),
        ),
        SurveyDto(
            "ENC-003", "Nutrición y hábitos saludables",
            listOf(
                single("ENC-003-1", "¿Consume frutas y verduras al menos 5 días por semana?", "Sí", "No"),
                single("ENC-003-2", "¿Realiza actividad física 30 minutos al día?", "Sí", "No", "A veces"),
                single("ENC-003-3", "¿Reduciría el consumo de tabaco o alcohol si recibe orientación?", "Sí", "No", "No aplica"),
            ),
        ),
    )

    // Texto de la demo. El definitivo lo redacta la FPC y llega versionado desde el front.
    private val consentTemplates = listOf(
        ConsentTemplateDto(
            id = "CONSENT-ADULT", version = "2026.1", type = "SELF",
            legalText = "Yo, {nombre}, con DNI {dni}, autorizo a la Fundación Peruana de Cáncer, a través del " +
                "Programa SEPA, a contactarme para el seguimiento y acompañamiento sobre los pasos a seguir " +
                "para la atención de salud.",
            plainText = "la Fundación Peruana de Cáncer, a través del Programa SEPA, le llame al celular que " +
                "usted registró, para acompañarle en los pasos de su atención de salud.",
        ),
        ConsentTemplateDto(
            id = "CONSENT-GUARDIAN", version = "2026.1", type = "GUARDIAN",
            legalText = "Yo, {tutor}, como padre, madre, tutor o cuidador de {menor}, autorizo a la Fundación " +
                "Peruana de Cáncer, a través del Programa SEPA, a contactarme para el seguimiento y " +
                "acompañamiento sobre los pasos a seguir para la atención de salud.",
            plainText = "la Fundación Peruana de Cáncer, a través del Programa SEPA, le llame a los celulares " +
                "que usted registró, para acompañar a {menor} en los pasos de su atención de salud.",
        ),
    )
}
