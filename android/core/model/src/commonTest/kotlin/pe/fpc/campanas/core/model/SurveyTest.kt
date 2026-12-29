package pe.fpc.campanas.core.model

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlin.time.Instant

class SurveyTest {
    private val yesNo = Question(
        "q1", "¿Fuma?", QuestionType.YES_NO,
        listOf(QuestionOption("q1-si", "Sí", 1), QuestionOption("q1-no", "No", 3)),
    )
    private val multiple = Question(
        "q2", "¿Qué hace?", QuestionType.MULTIPLE,
        listOf(QuestionOption("a", "Camina", 2), QuestionOption("b", "Nada", 1), QuestionOption("c", "Corre", 3)),
    )
    private val correct = Question(
        "q3", "¿Cada cuánto el PAP?", QuestionType.CORRECT,
        listOf(QuestionOption("x", "Cada año", correct = true), QuestionOption("y", "Nunca")),
        points = 2,
    )

    @Test
    fun scoresByOptionValueAndCorrectAnswer() {
        assertEquals(3, yesNo.score(listOf("q1-no")))
        assertEquals(5, multiple.score(listOf("a", "c")))
        assertEquals(2, correct.score(listOf("x")))
        assertEquals(0, correct.score(listOf("y")))
        assertEquals(0, yesNo.score(emptyList()))
    }

    @Test
    fun oldAnswersStoredAsTextStillScore() {
        assertEquals(1, yesNo.score(listOf("Sí")))
    }

    @Test
    fun maxScorePerType() {
        assertEquals(3, yesNo.maxScore)
        assertEquals(6, multiple.maxScore)
        assertEquals(2, correct.maxScore)
        assertEquals(8 to 11, scoreOf(listOf(yesNo, multiple, correct), mapOf("q1" to listOf("q1-no"), "q2" to listOf("a", "c"))))
    }

    @Test
    fun drawKeepsBankOrderAndSize() {
        val bank = (1..15).map { Question("p$it", "P$it", QuestionType.SINGLE, emptyList()) }
        val drawn = Survey("s", "S", bank, questionsToApply = 10).draw(Random(7))
        assertEquals(10, drawn.size)
        assertEquals(drawn.sortedBy { it.removePrefix("p").toInt() }, drawn)
        assertEquals(15, Survey("s", "S", bank, questionsToApply = 0).draw().size)
        assertEquals(15, Survey("s", "S", bank, questionsToApply = 20).draw().size)
    }

    @Test
    fun campaignWindow() {
        val c = Campaign(
            id = "C", name = "C", type = "", form = Form.ADULT, costCenter = CostCenter("", ""),
            territory = Territory("", "", "", null), interventions = emptySet(), screenings = emptyMap(),
            freeTextScreenings = emptyMap(), surveyIds = emptyList(),
            accessFrom = Instant.parse("2026-12-20T05:00:00Z"), accessUntil = Instant.parse("2026-12-26T04:59:59Z"),
        )
        assertTrue(c.isOpenAt(Instant.parse("2026-12-22T15:00:00Z")))
        assertTrue(!c.isOpenAt(Instant.parse("2026-12-19T15:00:00Z")))
        assertTrue(!c.isOpenAt(Instant.parse("2026-12-26T06:00:00Z")))
    }
}
