package pe.fpc.campanas.core.data.remote.mock

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import pe.fpc.campanas.core.data.remote.FindingDto
import pe.fpc.campanas.core.data.remote.ParticipantDto
import pe.fpc.campanas.core.data.remote.RecordDto
import pe.fpc.campanas.core.data.remote.RecordStatusDto
import pe.fpc.campanas.core.network.NetworkJson

/**
 * Backend simulado en memoria, compartido entre las fuentes mock. Guarda el padrón, controla
 * versiones por sección y simula la transcripción del audio. Un hallazgo pasa a «En revisión».
 */
internal class MockBackend {
    private val transcriptions = mutableMapOf<String, String>()
    private val participants = linkedMapOf<String, ParticipantDto>()

    @Synchronized
    fun onAudio(clientId: String, durationMs: Long) {
        val seconds = (durationMs / 1000).coerceAtLeast(1)
        transcriptions[clientId] =
            "[Transcripción de prueba] Audio de $seconds s recibido. En producción aquí llega el texto transcrito."
    }

    @Synchronized
    fun statuses(): List<RecordStatusDto> = transcriptions.map { (id, text) -> RecordStatusDto(id, null, text) }

    @Synchronized
    fun put(record: RecordDto) {
        val previous = participants[record.clientId]
        val versions = previous?.sectionVersions?.mapValues { it.value + 1 } ?: SECTIONS.associateWith { 1 }
        val results = record.examResults.filterValues { it != null }.mapValues { it.value!! }
        participants[record.clientId] = ParticipantDto(
            clientId = record.clientId, campaignId = record.campaignId, activityId = record.activityId,
            form = record.form, documentType = record.documentType, dni = record.dni, fullName = record.fullName,
            phone = record.phone, sex = record.sex, age = record.age, weightKg = record.weightKg,
            heightCm = record.heightCm, insurance = record.insurance, guardianName = record.guardianName,
            guardianRelationship = record.guardianRelationship, extraContactName = record.extraContactName, extraContactRelation = record.extraContactRelation,
            extraPhone = record.extraPhone, testTaken = record.testTaken, examsTaken = record.examsTaken,
            examResults = results, examResultOrigins = results.mapValues { "FIELD" },
            surveyAnswers = record.surveyAnswers, observationText = record.observationText,
            transcription = transcriptions[record.clientId],
            consentStatus = record.consentStatus, consentSignerName = record.consentSignerName,
            consentSignerRole = record.consentSignerRole, consentDecidedAt = record.consentDecidedAt,
            createdAt = record.createdAt, updatedAt = record.updatedAt, sectionVersions = versions,
            findings = findings(results),
        )
    }

    /** `null` si no existe; `Pair(false, actual)` si la versión no coincide. */
    @Synchronized
    fun patch(clientId: String, section: String, baseVersion: Int, values: JsonObject): Pair<Boolean, ParticipantDto>? {
        val current = participants[clientId] ?: return null
        if ((current.sectionVersions[section] ?: 0) != baseVersion) return false to current
        val json = NetworkJson.encodeToJsonElement(ParticipantDto.serializer(), current).jsonObject
        val merged = JsonObject(json + values + mapOf("updatedBy" to JsonPrimitive("Tú")))
        var updated = NetworkJson.decodeFromJsonElement(ParticipantDto.serializer(), merged)
        updated = updated.copy(
            sectionVersions = updated.sectionVersions + (section to baseVersion + 1),
            findings = findings(updated.examResults),
        )
        participants[clientId] = updated
        return true to updated
    }

    @Synchronized
    fun roster(): List<ParticipantDto> = participants.values.toList()

    private fun findings(results: Map<String, String>) = results
        .filterValues { it == "SUSPECTED" || it == "POSITIVE" }
        .map { (exam, result) -> FindingDto(examId = exam, result = result, stage = "IN_REVIEW") }

    private companion object {
        val SECTIONS = listOf("document", "identity", "contact", "companion", "consent", "exams", "survey", "observation", "groupTest")
    }
}
