package pe.fpc.campanas.feature.auth

import pe.fpc.campanas.core.data.repository.AuthError
import pe.fpc.campanas.core.ui.UiText
import pe.fpc.campanas.core.ui.toUiText
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

internal fun AuthError.toUiText(): UiText = when (this) {
    AuthError.InvalidCredentials -> UiText.Resource(R.string.auth_error_credentials)
    AuthError.AccountDisabled -> UiText.Resource(R.string.auth_error_disabled)
    AuthError.AccountOutOfPeriod -> UiText.Resource(R.string.auth_error_out_of_period)
    AuthError.MobileAccessDisabled -> UiText.Resource(R.string.auth_error_mobile_disabled)
    AuthError.AccessCodeRequired -> UiText.Resource(R.string.auth_error_code_required)
    AuthError.AccessCodeInvalid -> UiText.Resource(R.string.auth_error_code_invalid)
    is AuthError.NotAssigned -> UiText.Resource(R.string.auth_error_not_assigned, campaignName ?: "—")
    is AuthError.OutsideWindow -> {
        val from = validFrom
        val until = validUntil
        val name = campaignName ?: "—"
        when {
            from != null && isFuture(from) -> UiText.Resource(R.string.auth_error_window_future, name, shortDate(from))
            until != null -> UiText.Resource(R.string.auth_error_window_past, name, shortDate(until))
            else -> UiText.Resource(R.string.auth_error_window, name)
        }
    }
    is AuthError.TooManyAttempts -> UiText.Plural(R.plurals.auth_error_too_many, ((retryAfterSec ?: 900) + 59) / 60)
    is AuthError.Network -> error.toUiText()
}

private val SHORT = DateTimeFormatter.ofPattern("d MMM", Locale.forLanguageTag("es-PE"))

/** Fecha `YYYY-MM-DD` o instante ISO → «18 dic». */
internal fun shortDate(value: String): String =
    // En español el mes abreviado lleva punto («dic.»); las frases ya cierran con uno.
    runCatching { parseDate(value).format(SHORT).removeSuffix(".") }.getOrDefault(value)

private fun parseDate(value: String): LocalDate =
    if (value.length == 10) LocalDate.parse(value)
    else java.time.Instant.parse(value).atZone(ZoneId.systemDefault()).toLocalDate()

private fun isFuture(value: String): Boolean = runCatching { parseDate(value) > LocalDate.now() }.getOrDefault(false)
