package pe.fpc.campanas.core.data.mapper

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import pe.fpc.campanas.core.data.remote.ParticipantDto

class MergeServerTest {
    private val dto = ParticipantDto(
        clientId = "1", campaignId = "c", activityId = "a", form = "ADULT",
        dni = "12345678", fullName = "Ana", phone = "900000000",
        createdAt = "2026-01-01T00:00:00Z", updatedAt = "2026-01-02T00:00:00Z",
        sectionVersions = mapOf("identity" to 3, "contact" to 4),
        locks = mapOf("exams" to "HQ"),
    )

    @Test
    fun newRecordIsAlreadySynced() {
        val row = mergeServer(null, dto)
        assertTrue(row.uploaded)
        assertEquals("SYNCED", row.syncState)
        assertEquals(dto.sectionVersions, row.sectionVersions)
    }

    @Test
    fun preservesLocalContactAndBaseVersionWhileRefreshingIdentity() {
        val local = mergeServer(null, dto).copy(
            phone = "911111111", fullName = "Anterior", dirtySections = listOf("contact"),
            sectionVersions = mapOf("identity" to 1, "contact" to 2), syncState = "PENDING",
        )
        val merged = mergeServer(local, dto)
        assertEquals(local.phone, merged.phone)
        assertEquals(dto.fullName, merged.fullName)
        assertEquals(mapOf("identity" to 3, "contact" to 2), merged.sectionVersions)
        assertEquals(local.dirtySections, merged.dirtySections)
        assertEquals("PENDING", merged.syncState)
    }

    @Test
    fun draftIsUntouchedAndUnconfirmedUploadOnlyReceivesServerMetadata() {
        val local = mergeServer(null, dto).copy(uploaded = false, fullName = "Local", locks = emptyMap())
        val draft = local.copy(status = "DRAFT")
        assertEquals(draft, mergeServer(draft, dto))
        assertEquals(local.copy(locks = dto.locks), mergeServer(local, dto))
    }
}
