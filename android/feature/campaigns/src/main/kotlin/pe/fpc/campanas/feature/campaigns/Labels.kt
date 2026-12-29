package pe.fpc.campanas.feature.campaigns

import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.model.Activity
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

private val DayMonth = DateTimeFormatter.ofPattern("d MMM", Locale.forLanguageTag("es-PE"))

/** «16 dic»; el texto tal cual si no es una fecha. */
internal fun shortDay(date: String): String =
    runCatching { DayMonth.format(LocalDate.parse(date)) }.getOrDefault(date)

/** «13 – 15 dic» o «16 dic». Vacío para fechas de relleno (catálogo anterior a la v2). */
internal fun dateRange(start: String?, end: String?): String {
    if (start == null || start.startsWith("0000")) return ""
    if (end == null || end == start || end.startsWith("9999")) return shortDay(start)
    return "${shortDay(start)} – ${shortDay(end)}"
}

/** «Día 2 · Huancané» */
internal fun activityLabel(activity: Activity): String = "Día ${activity.day} · ${activity.place}"

internal fun today(): String = TrustedClock.today()

internal fun plusDays(date: String, days: Long): String = LocalDate.parse(date).plusDays(days).toString()

/** Fecha local `YYYY-MM-DD` de un instante. */
internal fun localDate(instant: kotlin.time.Instant): String =
    java.time.Instant.ofEpochMilli(instant.toEpochMilliseconds()).atZone(java.time.ZoneId.systemDefault()).toLocalDate().toString()
