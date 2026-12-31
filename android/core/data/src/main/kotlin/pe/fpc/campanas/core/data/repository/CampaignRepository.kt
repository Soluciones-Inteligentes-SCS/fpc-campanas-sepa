package pe.fpc.campanas.core.data.repository

import pe.fpc.campanas.core.data.time.TrustedClock
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Result
import pe.fpc.campanas.core.data.remote.CampaignDto
import pe.fpc.campanas.core.data.remote.IndividualSurveyDto
import pe.fpc.campanas.core.data.remote.CancerTypeDto
import pe.fpc.campanas.core.data.remote.ConsentTemplateDto
import pe.fpc.campanas.core.data.remote.RecordStatusDto
import pe.fpc.campanas.core.data.remote.SurveyDto
import pe.fpc.campanas.core.data.remote.SyncRemoteDataSource
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.database.dao.CatalogDao
import pe.fpc.campanas.core.database.dao.RecordDao
import pe.fpc.campanas.core.database.entity.ActivityColumn
import pe.fpc.campanas.core.database.entity.CampaignEntity
import pe.fpc.campanas.core.database.entity.CancerTypeEntity
import pe.fpc.campanas.core.database.entity.ConsentTemplateEntity
import pe.fpc.campanas.core.database.entity.ExamColumn
import pe.fpc.campanas.core.database.entity.OptionColumn
import pe.fpc.campanas.core.database.entity.QuestionColumn
import pe.fpc.campanas.core.database.entity.SurveyEntity
import pe.fpc.campanas.core.model.Activity
import pe.fpc.campanas.core.model.Campaign
import pe.fpc.campanas.core.model.CancerType
import pe.fpc.campanas.core.model.ConsentTemplate
import pe.fpc.campanas.core.model.CostCenter
import pe.fpc.campanas.core.model.Exam
import pe.fpc.campanas.core.model.Form
import pe.fpc.campanas.core.model.Intervention
import pe.fpc.campanas.core.model.Question
import pe.fpc.campanas.core.model.QuestionOption
import pe.fpc.campanas.core.model.QuestionType
import pe.fpc.campanas.core.model.SignerRole
import pe.fpc.campanas.core.model.Survey
import pe.fpc.campanas.core.model.Territory
import kotlin.time.Clock
import kotlin.time.Instant

/** Campañas publicadas en la app, con sus actividades, y catálogos. La base local es la fuente de verdad. */
interface CampaignRepository {
    val campaigns: Flow<List<Campaign>>
    val cancerTypes: Flow<List<CancerType>>
    val surveys: Flow<List<Survey>>

    /** Plantillas de consentimiento vigentes (D13). */
    val consentTemplates: Flow<List<ConsentTemplate>>

    /** Última sincronización exitosa; `null` si nunca se sincronizó. */
    val lastSyncAt: Flow<Instant?>

    /** Descarga campañas y catálogos y los guarda (RF-10). Requiere red. */
    suspend fun sync(): EmptyResult<DataError.Network>
}

internal class DefaultCampaignRepository(
    private val dao: CatalogDao,
    private val recordDao: RecordDao,
    private val remote: SyncRemoteDataSource,
    private val session: SessionStorage,
    private val clock: Clock = TrustedClock,
) : CampaignRepository {

    override val campaigns = dao.observeCampaigns().map { list -> list.map { it.toModel() } }
    override val cancerTypes = dao.observeCancerTypes().map { list -> list.map { it.toModel() } }
    override val surveys = dao.observeSurveys().map { list -> list.map { it.toModel() } }
    override val consentTemplates = dao.observeConsentTemplates().map { list -> list.map { it.toModel() } }
    override val lastSyncAt = session.lastSyncAt

    // Pendiente: el pull es completo; con el backend real será incremental (`since`) y
    // traerá las campañas desasignadas.
    override suspend fun sync(): EmptyResult<DataError.Network> =
        when (val result = remote.pull(since = session.lastSyncAtNow()?.toString())) {
            is Result.Failure -> result
            is Result.Success -> {
                val data = result.data
                TrustedClock.anchor(data.serverTime)
                // La encuesta del generador reemplaza a su versión sin puntajes del catálogo.
                val rich = data.campaigns.mapNotNull { it.individualSurvey }.distinctBy { it.id }.map { it.toEntity() }
                val richIds = rich.map { it.id }.toSet()
                dao.replaceAll(
                    // Si el servidor repite una campaña (mismo id), guardar una sola: la base
                    // local exige ids únicos y un duplicado cerraba la app.
                    campaigns = data.campaigns.distinctBy { it.id }.mapIndexed { i, dto -> dto.toEntity(i) },
                    cancerTypes = data.cancerTypes.mapIndexed { i, dto -> dto.toEntity(i) },
                    surveys = data.surveys.filter { it.id !in richIds }.map { it.toEntity() } + rich,
                    consentTemplates = data.consentTemplates.map { it.toEntity() },
                )
                applyTranscriptions(data.recordStatuses)
                session.setLastSync(clock.now())
                Result.Success(Unit)
            }
        }

    // Transcripción de los audios propios. No pisa una que ya exista (pudo editarse aquí). El
    // estado SEPA llega con el padrón, por hallazgo.
    private suspend fun applyTranscriptions(statuses: List<RecordStatusDto>) {
        statuses.forEach { status ->
            status.transcription?.let { recordDao.setTranscriptionIfEmpty(status.clientId, it) }
        }
    }
}

private fun ConsentTemplateDto.toEntity() = ConsentTemplateEntity(
    id = id, version = version, role = if (type == "GUARDIAN") "GUARDIAN" else "SELF",
    legalText = legalText, plainText = plainText,
)

private fun ConsentTemplateEntity.toModel() = ConsentTemplate(
    id = id, version = version, role = if (role == "GUARDIAN") SignerRole.GUARDIAN else SignerRole.SELF,
    legalText = legalText, plainText = plainText,
)

private fun CampaignDto.toEntity(position: Int) = CampaignEntity(
    id = id, name = name, type = type, form = form,
    costCenterCode = costCenter.code, costCenterName = costCenter.name,
    region = region, province = province, district = district, populatedCenter = populatedCenter,
    interventions = interventions, screenings = screenings, freeTextScreenings = freeTextScreenings,
    surveyIds = surveyIds, position = position,
    startDate = startDate, endDate = endDate,
    activities = activities.map {
        ActivityColumn(
            id = it.id, day = it.day, name = it.name, startDate = it.startDate, endDate = it.endDate,
            region = it.region, province = it.province, district = it.district,
            populatedCenter = it.populatedCenter, healthFacility = it.healthFacility?.name,
            interventions = it.interventions, screenings = it.screenings, surveyIds = it.surveyIds,
            registersParticipants = it.registersParticipants, requiresConsent = it.requiresConsent,
            acceptsResults = it.acceptsResults,
        )
    },
    accessFrom = access?.validFrom,
    accessUntil = access?.validUntil,
    groupTestMax = groupTest?.maxScore,
    accessCode = accessCode,
)

private fun IndividualSurveyDto.toEntity() = SurveyEntity(
    id = id, name = name, questionsToApply = questionsToApply,
    questions = questions.map { q ->
        QuestionColumn(
            id = q.id, text = q.text, type = q.type, options = q.options.map { it.text },
            choices = q.options.map { OptionColumn(it.id, it.text, it.value, it.correct) },
            points = q.points,
        )
    },
)

private fun CancerTypeDto.toEntity(position: Int) = CancerTypeEntity(
    id = id, name = name, colorHex = color, exams = exams.map { ExamColumn(it.id, it.name) }, position = position,
)

private fun SurveyDto.toEntity() = SurveyEntity(
    id = id, name = name, questions = questions.map { QuestionColumn(it.id, it.text, it.type, it.options) },
)

private fun interventionsOf(values: List<String>) =
    values.mapNotNull { runCatching { Intervention.valueOf(it) }.getOrNull() }.toSet()

private fun CampaignEntity.toModel(): Campaign {
    val form = runCatching { Form.valueOf(form) }.getOrDefault(Form.ADULT)
    val territory = Territory(region, province, district, populatedCenter)
    val activities = activities.map {
        Activity(
            id = it.id, campaignId = id, day = it.day, name = it.name,
            startDate = it.startDate, endDate = it.endDate,
            territory = Territory(it.region, it.province, it.district, it.populatedCenter),
            healthFacility = it.healthFacility,
            interventions = interventionsOf(it.interventions),
            screenings = it.screenings.filterValues { exams -> exams.isNotEmpty() },
            surveyIds = it.surveyIds,
            registersParticipants = it.registersParticipants,
            requiresConsent = it.requiresConsent,
            acceptsResults = it.acceptsResults,
        )
    }.ifEmpty {
        // Catálogo bajado antes de la v2: una sola actividad con los datos de la campaña,
        // sin fechas (se ofrece siempre). Se reemplaza en la próxima descarga.
        val screening = Intervention.SCREENING in interventionsOf(interventions)
        listOf(
            Activity(
                id = "$id-A1", campaignId = id, day = 1, name = name,
                startDate = "0000-01-01", endDate = "9999-12-31", territory = territory, healthFacility = null,
                interventions = interventionsOf(interventions),
                screenings = if (screening) screenings.filterValues { it.isNotEmpty() } else emptyMap(),
                surveyIds = surveyIds, registersParticipants = true,
                requiresConsent = form != Form.AWARENESS, acceptsResults = screening,
            ),
        )
    }
    return Campaign(
        id = id, name = name, type = type, form = form,
        costCenter = CostCenter(costCenterCode, costCenterName),
        territory = territory,
        interventions = interventionsOf(interventions),
        screenings = screenings, freeTextScreenings = freeTextScreenings, surveyIds = surveyIds,
        startDate = startDate, endDate = endDate, activities = activities,
        accessFrom = accessFrom?.let { runCatching { Instant.parse(it) }.getOrNull() },
        accessUntil = accessUntil?.let { runCatching { Instant.parse(it) }.getOrNull() },
        groupTestMax = groupTestMax,
        accessCode = accessCode,
    )
}

private fun CancerTypeEntity.toModel() = CancerType(
    id = id, name = name, colorHex = colorHex, exams = exams.map { Exam(it.id, it.name) },
)

private fun SurveyEntity.toModel() = Survey(
    id = id, name = name, questionsToApply = questionsToApply,
    questions = questions.map {
        Question(
            id = it.id, text = it.text,
            type = runCatching { QuestionType.valueOf(it.type) }.getOrDefault(QuestionType.SINGLE),
            // Encuestas anteriores: el texto hace de id (así se guardaban las respuestas).
            options = it.choices.ifEmpty { it.options.map { text -> OptionColumn(text, text) } }
                .map { o -> QuestionOption(o.id, o.text, o.value, o.correct) },
            points = it.points,
        )
    },
)
