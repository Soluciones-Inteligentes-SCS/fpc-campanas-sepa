package pe.fpc.campanas.core.data.mapper

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import pe.fpc.campanas.core.data.remote.GroupTestScoreDto
import pe.fpc.campanas.core.data.remote.ParticipantDto
import pe.fpc.campanas.core.data.remote.RecordDto
import pe.fpc.campanas.core.database.entity.ConflictColumn
import pe.fpc.campanas.core.database.entity.FindingColumn
import pe.fpc.campanas.core.database.entity.RecordEntity
import pe.fpc.campanas.core.model.AudioNote
import pe.fpc.campanas.core.model.BeneficiaryRecord
import pe.fpc.campanas.core.model.Consent
import pe.fpc.campanas.core.model.ConsentStatus
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.Finding
import pe.fpc.campanas.core.model.FindingStage
import pe.fpc.campanas.core.model.Form
import pe.fpc.campanas.core.model.GroupTest
import pe.fpc.campanas.core.model.Insurance
import pe.fpc.campanas.core.model.RecordOrigin
import pe.fpc.campanas.core.model.RecordSection
import pe.fpc.campanas.core.model.RecordStatus
import pe.fpc.campanas.core.model.ResultOrigin
import pe.fpc.campanas.core.model.ScreeningResult
import pe.fpc.campanas.core.model.SectionConflict
import pe.fpc.campanas.core.model.Sex
import pe.fpc.campanas.core.model.SignerRole
import pe.fpc.campanas.core.model.SyncState
import pe.fpc.campanas.core.model.groupPhone
import pe.fpc.campanas.core.network.NetworkJson
import kotlin.time.Instant

private inline fun <reified T : Enum<T>> String?.toEnum(): T? =
    this?.let { value -> enumValues<T>().firstOrNull { it.name == value } }

private fun String?.toInstantOrNull(): Instant? = this?.let { runCatching { Instant.parse(it) }.getOrNull() }

private fun Long.toIso(): String = Instant.fromEpochMilliseconds(this).toString()

// ---------------------------------------------------------------- entidad ↔ modelo

internal fun RecordEntity.toModel() = BeneficiaryRecord(
    id = id, userId = userId, workdayId = workdayId, campaignId = campaignId, activityId = activityId,
    form = form.toEnum<Form>() ?: Form.ADULT,
    status = status.toEnum<RecordStatus>() ?: RecordStatus.DRAFT,
    documentType = documentType.toEnum<DocumentType>() ?: DocumentType.DNI,
    dni = dni, fullName = fullName, sex = sex.toEnum<Sex>(), age = age, weightKg = weightKg, heightCm = heightCm,
    guardianName = guardianName, guardianRelationship = guardianRelationship, phone = phone,
    extraContactName = extraContactName, extraPhone = extraPhone, extraContactRelation = extraContactRelation,
    insurance = insurance.toEnum<Insurance>(), testTaken = testTaken, priorSymptoms = priorSymptoms,
    observationText = observationText,
    audio = audioPath?.let { AudioNote(it, audioDurationMs ?: 0, audioUploaded) },
    transcription = transcription,
    examsTaken = examsTaken,
    examResults = examResults.mapNotNull { (k, v) -> v.toEnum<ScreeningResult>()?.let { k to it } }.toMap(),
    examResultOrigins = examResultOrigins.mapNotNull { (k, v) -> v.toEnum<ResultOrigin>()?.let { k to it } }.toMap(),
    medicalIndication = medicalIndication, followUp = followUp,
    surveyAnswers = surveyAnswers,
    surveyQuestionIds = surveyQuestionIds,
    groupTest = if (groupTestPre == null && groupTestPost == null) null else GroupTest(groupTestPre, groupTestPost),
    consent = Consent(
        status = consentStatus.toEnum<ConsentStatus>() ?: ConsentStatus.PENDING,
        signerName = consentSignerName,
        signerRole = consentSignerRole.toEnum<SignerRole>() ?: SignerRole.SELF,
        templateId = consentTemplateId, templateVersion = consentTemplateVersion,
        signaturePath = signaturePath,
        decidedAt = consentDecidedAtMillis?.let(Instant::fromEpochMilliseconds),
    ),
    createdAt = Instant.fromEpochMilliseconds(createdAtMillis),
    updatedAt = Instant.fromEpochMilliseconds(updatedAtMillis),
    syncState = syncState.toEnum<SyncState>() ?: SyncState.PENDING,
    origin = origin.toEnum<RecordOrigin>() ?: RecordOrigin.APP,
    registeredByName = registeredByName, updatedByName = updatedByName,
    sectionVersions = sectionVersions.mapNotNull { (k, v) -> RecordSection.fromWire(k)?.let { it to v } }.toMap(),
    dirtySections = dirtySections.mapNotNull(RecordSection::fromWire).toSet(),
    uploaded = uploaded,
    locks = locks.mapNotNull { (k, v) -> RecordSection.fromWire(k)?.let { it to v } }.toMap(),
    findings = findings.map { it.toModel() },
    missingForSepa = missingForSepa,
    syncError = syncError,
    conflict = conflict?.let { c ->
        RecordSection.fromWire(c.section)?.let { SectionConflict(it, c.serverVersion, c.byName, c.serverSummary) }
    },
)

private fun FindingColumn.toModel() = Finding(
    examId = examId,
    result = result.toEnum<ScreeningResult>() ?: ScreeningResult.SUSPECTED,
    stage = stage.toEnum<FindingStage>() ?: FindingStage.IN_REVIEW,
    stageAt = stageAtMillis?.let(Instant::fromEpochMilliseconds),
    contactAttempts = contactAttempts,
    closureReason = closureReason,
)

/**
 * Modelo → entidad. Lo que el modelo no expone (firma subida, hallazgos, conflicto con su
 * JSON) se toma de [previous].
 */
internal fun BeneficiaryRecord.toEntity(previous: RecordEntity?) = RecordEntity(
    id = id, userId = userId, workdayId = workdayId, campaignId = campaignId, form = form.name,
    status = status.name, fullName = fullName, dni = dni, sex = sex?.name, age = age, weightKg = weightKg,
    heightCm = heightCm, guardianName = guardianName, phone = phone, extraContactName = extraContactName,
    extraPhone = extraPhone, insurance = insurance?.name, testTaken = testTaken, priorSymptoms = priorSymptoms,
    observationText = observationText, audioPath = audio?.path, audioDurationMs = audio?.durationMs,
    audioUploaded = audio?.uploaded ?: false, transcription = transcription,
    appliesSepa = hasFinding, followUp = followUp || hasFinding, examsTaken = examsTaken,
    medicalIndication = medicalIndication, screeningResult = screeningResult?.name, surveyAnswers = surveyAnswers,
    consentStatus = consent.status.name, consentSignerName = consent.signerName,
    consentSignerRole = consent.signerRole.name, consentTemplateId = consent.templateId,
    consentTemplateVersion = consent.templateVersion, signaturePath = consent.signaturePath,
    // La firma ya subida solo se vuelve a subir si cambió el archivo.
    signatureUploaded = previous != null && previous.signatureUploaded && previous.signaturePath == consent.signaturePath,
    consentDecidedAtMillis = consent.decidedAt?.toEpochMilliseconds(),
    remoteSepa = previous?.remoteSepa,
    createdAtMillis = createdAt.toEpochMilliseconds(), updatedAtMillis = updatedAt.toEpochMilliseconds(),
    syncState = syncState.name,
    activityId = activityId, documentType = documentType.name, guardianRelationship = guardianRelationship,
    examResults = examResults.mapValues { it.value.name },
    examResultOrigins = examResultOrigins.mapValues { it.value.name },
    origin = origin.name, registeredByName = registeredByName, updatedByName = updatedByName,
    sectionVersions = sectionVersions.mapKeys { it.key.wire },
    dirtySections = dirtySections.map { it.wire },
    uploaded = uploaded,
    locks = locks.mapKeys { it.key.wire },
    findings = previous?.findings ?: emptyList(),
    missingForSepa = missingForSepa,
    syncError = syncError,
    conflict = previous?.conflict?.takeIf { conflict != null },
    surveyQuestionIds = surveyQuestionIds,
    groupTestPre = groupTest?.pre,
    groupTestPost = groupTest?.post,
    extraContactRelation = extraContactRelation,
)

// ---------------------------------------------------------------- envío

/** Alta completa (PUT). Las pruebas sin resultado van como `null` (pendiente). */
internal fun RecordEntity.toDto() = RecordDto(
    clientId = id, workdayId = workdayId, campaignId = campaignId, form = form, fullName = fullName, dni = dni,
    sex = sex, age = age, weightKg = weightKg, heightCm = heightCm, guardianName = guardianName, phone = phone,
    extraContactName = extraContactName, extraPhone = extraPhone, insurance = insurance, testTaken = testTaken,
    priorSymptoms = priorSymptoms, observationText = observationText, appliesSepa = appliesSepa,
    followUp = followUp, examsTaken = examsTaken, medicalIndication = medicalIndication,
    screeningResult = screeningResult, surveyAnswers = surveyAnswers, consentStatus = consentStatus,
    consentSignerName = consentSignerName.takeIf { it.isNotBlank() && consentStatus != ConsentStatus.PENDING.name },
    consentSignerRole = consentSignerRole.takeIf { consentStatus != ConsentStatus.PENDING.name },
    consentTemplateId = consentTemplateId, consentTemplateVersion = consentTemplateVersion,
    consentDecidedAt = consentDecidedAtMillis?.toIso(),
    createdAt = createdAtMillis.toIso(), updatedAt = updatedAtMillis.toIso(),
    activityId = activityId, documentType = documentType, guardianRelationship = guardianRelationship,
    examResults = examsTaken.associateWith { examResults[it] } + examResults,
    surveyQuestionIds = surveyQuestionIds,
    groupTest = groupTestOrNull(),
    extraContactRelation = extraContactRelation,
)

private fun RecordEntity.groupTestOrNull() =
    if (groupTestPre == null && groupTestPost == null) null else GroupTestScoreDto(groupTestPre, groupTestPost)

private fun str(value: String?) = value?.let(::JsonPrimitive) ?: JsonNull

/** Valores de una sección para el PATCH (mismos nombres que `RecordDto`). */
internal fun RecordEntity.sectionValues(section: RecordSection): JsonObject = buildJsonObject {
    when (section) {
        RecordSection.DOCUMENT -> {
            put("documentType", JsonPrimitive(documentType))
            put("dni", JsonPrimitive(dni))
        }
        RecordSection.IDENTITY -> {
            put("fullName", JsonPrimitive(fullName))
            put("sex", str(sex))
            put("age", age?.let(::JsonPrimitive) ?: JsonNull)
            put("insurance", str(insurance))
            put("weightKg", weightKg?.let(::JsonPrimitive) ?: JsonNull)
            put("heightCm", heightCm?.let(::JsonPrimitive) ?: JsonNull)
            put("priorSymptoms", str(priorSymptoms))
        }
        RecordSection.CONTACT -> {
            put("phone", JsonPrimitive(phone))
            put("extraContactName", str(extraContactName))
            put("extraContactRelation", str(extraContactRelation))
            put("extraPhone", str(extraPhone))
        }
        RecordSection.COMPANION -> {
            put("guardianName", str(guardianName))
            put("guardianRelationship", str(guardianRelationship))
        }
        RecordSection.CONSENT -> {
            put("consentStatus", JsonPrimitive(consentStatus))
            put("consentTemplateId", str(consentTemplateId))
            put("consentTemplateVersion", str(consentTemplateVersion))
            put("consentSignerName", str(consentSignerName.takeIf { it.isNotBlank() }))
            put("consentSignerRole", str(consentSignerRole.takeIf { consentStatus != ConsentStatus.PENDING.name }))
            put("consentDecidedAt", str(consentDecidedAtMillis?.toIso()))
        }
        RecordSection.EXAMS -> {
            put("testTaken", testTaken?.let(::JsonPrimitive) ?: JsonNull)
            put("examsTaken", JsonArray(examsTaken.map(::JsonPrimitive)))
            put("examResults", JsonObject(examResults.mapValues { JsonPrimitive(it.value) }))
            put("medicalIndication", str(medicalIndication))
            put("followUp", JsonPrimitive(followUp))
        }
        RecordSection.SURVEY -> {
            put("surveyAnswers", JsonObject(surveyAnswers.mapValues { (_, v) -> JsonArray(v.map(::JsonPrimitive)) }))
            if (surveyQuestionIds.isNotEmpty()) put("surveyQuestionIds", JsonArray(surveyQuestionIds.map(::JsonPrimitive)))
        }
        RecordSection.GROUP_TEST -> put(
            "groupTest",
            groupTestOrNull()?.let {
                buildJsonObject {
                    put("pre", it.pre?.let(::JsonPrimitive) ?: JsonNull)
                    put("post", it.post?.let(::JsonPrimitive) ?: JsonNull)
                }
            } ?: JsonNull,
        )
        RecordSection.OBSERVATION -> put("observationText", str(observationText))
    }
}

// ---------------------------------------------------------------- padrón

private fun originOf(value: String) = when (value) {
    "WEB_MANUAL" -> RecordOrigin.WEB
    "IMPORTACION_EXCEL" -> RecordOrigin.IMPORT
    else -> RecordOrigin.APP
}

/** Copia a [to] los campos de [section] que tiene [from]. */
internal fun copySection(from: RecordEntity, to: RecordEntity, section: RecordSection): RecordEntity = when (section) {
    RecordSection.DOCUMENT -> to.copy(documentType = from.documentType, dni = from.dni)
    RecordSection.IDENTITY -> to.copy(
        fullName = from.fullName, sex = from.sex, age = from.age, insurance = from.insurance,
        weightKg = from.weightKg, heightCm = from.heightCm, priorSymptoms = from.priorSymptoms,
    )
    RecordSection.CONTACT -> to.copy(
        phone = from.phone, extraContactName = from.extraContactName,
        extraContactRelation = from.extraContactRelation, extraPhone = from.extraPhone,
    )
    RecordSection.COMPANION -> to.copy(guardianName = from.guardianName, guardianRelationship = from.guardianRelationship)
    RecordSection.CONSENT -> to.copy(
        consentStatus = from.consentStatus, consentSignerName = from.consentSignerName,
        consentSignerRole = from.consentSignerRole, consentTemplateId = from.consentTemplateId,
        consentTemplateVersion = from.consentTemplateVersion, consentDecidedAtMillis = from.consentDecidedAtMillis,
        signaturePath = from.signaturePath, signatureUploaded = from.signatureUploaded,
    )
    RecordSection.EXAMS -> to.copy(
        testTaken = from.testTaken, examsTaken = from.examsTaken, examResults = from.examResults,
        examResultOrigins = from.examResultOrigins, medicalIndication = from.medicalIndication,
        followUp = from.followUp, screeningResult = from.screeningResult, appliesSepa = from.appliesSepa,
    )
    RecordSection.SURVEY -> to.copy(surveyAnswers = from.surveyAnswers, surveyQuestionIds = from.surveyQuestionIds)
    RecordSection.GROUP_TEST -> to.copy(groupTestPre = from.groupTestPre, groupTestPost = from.groupTestPost)
    RecordSection.OBSERVATION -> to.copy(observationText = from.observationText)
}

private val ResultNames = setOf("NEGATIVE", "SUSPECTED", "POSITIVE")

/** Fila del padrón como la tiene el servidor, conservando lo que solo vive en el teléfono. */
internal fun ParticipantDto.toEntity(local: RecordEntity?): RecordEntity {
    val results = examResults.filterValues { it in ResultNames }
    val worst = when {
        "POSITIVE" in results.values -> "POSITIVE"
        "SUSPECTED" in results.values -> "SUSPECTED"
        results.isNotEmpty() -> "NEGATIVE"
        else -> null
    }
    val finding = worst == "POSITIVE" || worst == "SUSPECTED"
    return RecordEntity(
        id = clientId,
        userId = registeredById ?: local?.userId.orEmpty(),
        workdayId = local?.workdayId.orEmpty(),
        campaignId = campaignId, form = form, status = RecordStatus.SAVED.name,
        fullName = fullName, dni = dni, sex = sex, age = age, weightKg = weightKg, heightCm = heightCm,
        guardianName = guardianName, phone = phone, extraContactName = extraContactName, extraPhone = extraPhone,
        insurance = insurance, testTaken = testTaken, priorSymptoms = local?.priorSymptoms,
        observationText = observationText,
        audioPath = local?.audioPath, audioDurationMs = local?.audioDurationMs, audioUploaded = local?.audioUploaded ?: false,
        transcription = transcription ?: local?.transcription,
        appliesSepa = finding, followUp = finding,
        examsTaken = (examsTaken + results.keys).distinct(),
        medicalIndication = local?.medicalIndication, screeningResult = worst, surveyAnswers = surveyAnswers,
        consentStatus = consentStatus, consentSignerName = consentSignerName.orEmpty(),
        consentSignerRole = consentSignerRole ?: SignerRole.SELF.name,
        consentTemplateId = local?.consentTemplateId, consentTemplateVersion = local?.consentTemplateVersion,
        signaturePath = local?.signaturePath,
        signatureUploaded = local?.signatureUploaded ?: false,
        consentDecidedAtMillis = consentDecidedAt.toInstantOrNull()?.toEpochMilliseconds(),
        remoteSepa = null,
        createdAtMillis = createdAt.toInstantOrNull()?.toEpochMilliseconds() ?: local?.createdAtMillis ?: 0,
        updatedAtMillis = updatedAt.toInstantOrNull()?.toEpochMilliseconds() ?: local?.updatedAtMillis ?: 0,
        syncState = SyncState.SYNCED.name,
        activityId = activityId ?: local?.activityId,
        documentType = documentType, guardianRelationship = guardianRelationship,
        examResults = results, examResultOrigins = examResultOrigins,
        origin = originOf(origin).name, registeredByName = registeredBy, updatedByName = updatedBy,
        sectionVersions = sectionVersions, dirtySections = emptyList(), uploaded = true,
        locks = locks,
        findings = findings.map {
            FindingColumn(
                it.examId, it.result, it.stage, it.stageAt.toInstantOrNull()?.toEpochMilliseconds(),
                it.contactAttempts, it.closureReason,
            )
        },
        missingForSepa = missingForSepa, syncError = null, conflict = null,
        surveyQuestionIds = surveyQuestionIds,
        groupTestPre = groupTest?.pre, groupTestPost = groupTest?.post,
        extraContactRelation = extraContactRelation,
    )
}

/**
 * Mezcla lo que llega del servidor con la ficha local: las secciones editadas aquí y aún no
 * enviadas se conservan (con su versión base), el resto se actualiza. Un alta propia que el
 * servidor todavía no confirmó no se toca, salvo el estado de SEPA.
 */
internal fun mergeServer(local: RecordEntity?, dto: ParticipantDto): RecordEntity {
    val server = dto.toEntity(local)
    if (local == null) return server
    if (local.status == RecordStatus.DRAFT.name) return local
    if (!local.uploaded) {
        return local.copy(findings = server.findings, locks = server.locks, missingForSepa = server.missingForSepa)
    }
    val dirty = local.dirtySections.mapNotNull(RecordSection::fromWire)
    var merged = server
    for (section in dirty) merged = copySection(local, merged, section)
    return merged.copy(
        dirtySections = local.dirtySections,
        sectionVersions = merged.sectionVersions + dirty.associate { it.wire to (local.sectionVersions[it.wire] ?: 0) },
        syncState = if (dirty.isEmpty()) SyncState.SYNCED.name else local.syncState,
        syncError = local.syncError.takeIf { dirty.isNotEmpty() },
        conflict = local.conflict,
    )
}

/** Conflicto en [section] con lo que tiene el servidor, para elegir cuál queda. */
internal fun ParticipantDto.toConflict(section: RecordSection) = ConflictColumn(
    section = section.wire,
    serverVersion = sectionVersions[section.wire] ?: 0,
    byName = updatedBy,
    serverSummary = summary(section),
    serverJson = NetworkJson.encodeToString(ParticipantDto.serializer(), this),
)

internal fun ConflictColumn.server(): ParticipantDto =
    NetworkJson.decodeFromString(ParticipantDto.serializer(), serverJson)

private fun ParticipantDto.summary(section: RecordSection): String = when (section) {
    RecordSection.DOCUMENT -> if (dni.isBlank()) "Sin documento" else "$documentType $dni"
    RecordSection.IDENTITY -> listOfNotNull(fullName, age?.let { "$it años" }).joinToString(" · ")
    RecordSection.CONTACT -> listOfNotNull(
        phone.takeIf { it.isNotBlank() }?.let(::groupPhone),
        extraPhone?.let { "otro: ${groupPhone(it)}" },
    ).joinToString(" · ").ifBlank { "Sin celular" }
    RecordSection.COMPANION -> listOfNotNull(guardianName, guardianRelationship).joinToString(" · ").ifBlank { "Sin acompañante" }
    RecordSection.CONSENT -> when (consentStatus) {
        "SIGNED" -> "Firmado por ${consentSignerName.orEmpty()}"
        "REFUSED" -> "No aceptó"
        else -> "Sin firma"
    }
    RecordSection.EXAMS -> examsTaken.joinToString { e -> examResults[e]?.let { "$e: $it" } ?: e }.ifBlank { "Sin pruebas" }
    RecordSection.SURVEY -> "${surveyAnswers.size} respuestas"
    RecordSection.GROUP_TEST -> groupTest?.let { "Pre ${it.pre ?: "—"} · Post ${it.post ?: "—"}" } ?: "Sin puntaje"
    RecordSection.OBSERVATION -> observationText ?: "Sin observación"
}
