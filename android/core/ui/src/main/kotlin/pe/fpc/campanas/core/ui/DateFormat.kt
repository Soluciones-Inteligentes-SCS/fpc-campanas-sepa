package pe.fpc.campanas.core.ui

import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.time.Instant
import kotlin.time.toJavaInstant

private val ShortDateTime: DateTimeFormatter =
    DateTimeFormatter.ofPattern("d MMM, HH:mm", Locale.forLanguageTag("es-PE"))

/** "16 nov, 08:12" en la zona del teléfono. */
fun formatShortDateTime(instant: Instant): String =
    ShortDateTime.format(instant.toJavaInstant().atZone(ZoneId.systemDefault()))

private val ShortDate: DateTimeFormatter = DateTimeFormatter.ofPattern("d/MM", Locale.forLanguageTag("es-PE"))
private val TimeOnly: DateTimeFormatter = DateTimeFormatter.ofPattern("HH:mm", Locale.forLanguageTag("es-PE"))

/** "16/12" */
fun formatShortDate(instant: Instant): String = ShortDate.format(instant.toJavaInstant().atZone(ZoneId.systemDefault()))

/** "19:42" */
fun formatTime(instant: Instant): String = TimeOnly.format(instant.toJavaInstant().atZone(ZoneId.systemDefault()))

/** "hace 5 min", "hace 2 h", "hace 3 días": frescura de lo descargado o enviado. */
fun formatAgo(instant: Instant, now: Instant = kotlin.time.Clock.System.now()): String {
    val minutes = (now - instant).inWholeMinutes.coerceAtLeast(0)
    return when {
        minutes < 1 -> "hace un momento"
        minutes < 60 -> "hace $minutes min"
        minutes < 60 * 24 -> "hace ${minutes / 60} h"
        minutes < 60 * 48 -> "ayer"
        else -> "hace ${minutes / (60 * 24)} días"
    }
}
