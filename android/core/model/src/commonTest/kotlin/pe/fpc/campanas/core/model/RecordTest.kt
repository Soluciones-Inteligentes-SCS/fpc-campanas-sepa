package pe.fpc.campanas.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Instant

class RecordTest {
    private val now = Instant.fromEpochMilliseconds(0)
    private val record = BeneficiaryRecord(
        id = "1", userId = "u", workdayId = "w", campaignId = "c", activityId = "a",
        form = Form.ADULT, status = RecordStatus.SAVED, documentType = DocumentType.DNI,
        dni = "12345678", fullName = "Ana", sex = Sex.FEMALE, age = 18,
        weightKg = null, heightCm = null, guardianName = null, guardianRelationship = null,
        phone = "900000000", extraContactName = null, extraPhone = null, insurance = Insurance.SIS,
        testTaken = true, priorSymptoms = null, observationText = null, audio = null,
        transcription = null, examsTaken = listOf("A", "B", "C"), examResults = emptyMap(),
        medicalIndication = null, followUp = false, surveyAnswers = emptyMap(),
        consent = Consent(status = ConsentStatus.SIGNED), createdAt = now, updatedAt = now,
        syncState = SyncState.PENDING,
    )

    @Test
    fun worstResultDoesNotDependOnOrder() {
        assertNull(record.screeningResult)
        val negative = record.copy(examResults = mapOf("B" to ScreeningResult.NEGATIVE))
        assertFalse(negative.hasFinding)
        assertEquals(ScreeningResult.NEGATIVE, negative.screeningResult)
        val suspected = record.copy(examResults = negative.examResults + ("C" to ScreeningResult.SUSPECTED))
        assertTrue(suspected.hasFinding)
        assertEquals(ScreeningResult.SUSPECTED, suspected.screeningResult)
        assertEquals(listOf("A"), suspected.pendingResults)
        val positive = mapOf("A" to ScreeningResult.POSITIVE)
        for (results in listOf(positive + suspected.examResults, suspected.examResults + positive)) {
            assertEquals(ScreeningResult.POSITIVE, record.copy(examResults = results).screeningResult)
        }
    }

    @Test
    fun minorsNeedCompanionAndGuardianSignature() {
        assertEquals(SignerRole.SELF, record.signerRole())
        assertTrue(record.missing(null, emptyList()).isEmpty())
        for (minor in listOf(record.copy(age = 17), record.copy(form = Form.CHILD, age = null))) {
            assertEquals(SignerRole.GUARDIAN, minor.signerRole())
            assertEquals(listOf(MissingItem.COMPANION), minor.missing(null, emptyList()))
            assertTrue(minor.copy(guardianName = "Luz").missing(null, emptyList()).isEmpty())
        }
    }

    @Test
    fun missingReflectsActivityAndConsent() {
        val activity = Activity(
            "a", "c", 1, "Actividad", "2026-01-01", "2026-01-01",
            Territory("Lima", "Lima", "Lima", null), null, setOf(Intervention.SCREENING),
            mapOf("X" to record.examsTaken), listOf("s"),
            registersParticipants = true, requiresConsent = true, acceptsResults = true,
        )
        val incomplete = record.copy(phone = "123", consent = Consent())
        assertEquals(
            listOf(MissingItem.PHONE, MissingItem.CONSENT, MissingItem.RESULTS, MissingItem.SURVEY),
            incomplete.missing(activity, listOf("q")),
        )
        assertTrue(record.missing(activity.copy(acceptsResults = false), emptyList()).isEmpty())
        val refused = incomplete.copy(consent = Consent(status = ConsentStatus.REFUSED))
        assertTrue(refused.missing(activity, listOf("q")).isEmpty())
    }

    @Test
    fun documentIsOptionalButFlaggedAndAdultsMayHaveCompanion() {
        val noDocument = record.copy(dni = "")
        assertFalse(noDocument.hasDocument)
        assertNull(noDocument.documentLabel)
        assertEquals(listOf(MissingItem.DOCUMENT), noDocument.missing(null, emptyList()))
        assertEquals("DNI 12345678", record.documentLabel)
        assertTrue(DocumentType.DNI.isValidOrBlank(""))
        assertFalse(DocumentType.DNI.isValidOrBlank("1234"))
        // Un adulto puede venir acompañado: no lo vuelve obligatorio ni cambia quién firma.
        val accompanied = record.copy(guardianName = "Luz", guardianRelationship = "Hija o hijo")
        assertTrue(accompanied.hasCompanion)
        assertEquals(SignerRole.SELF, accompanied.signerRole())
        assertTrue(accompanied.missing(null, emptyList()).isEmpty())
    }
}
