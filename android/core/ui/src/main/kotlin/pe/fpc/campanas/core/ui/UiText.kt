package pe.fpc.campanas.core.ui

import android.content.res.Resources
import androidx.annotation.PluralsRes
import androidx.annotation.StringRes
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import pe.fpc.campanas.core.common.DataError

/** Texto para la UI sin depender de `Context` en el ViewModel. */
@Immutable
sealed interface UiText {
    data class Dynamic(val value: String) : UiText

    class Resource(@StringRes val id: Int, vararg val args: Any) : UiText {
        override fun equals(other: Any?): Boolean =
            other is Resource && other.id == id && other.args.contentEquals(args)

        override fun hashCode(): Int = 31 * id + args.contentHashCode()
    }

    /** Texto en singular o plural según [count] (que también se pasa como primer argumento). */
    data class Plural(@PluralsRes val id: Int, val count: Int) : UiText

    @Composable
    fun asString(): String = when (this) {
        is Dynamic -> value
        is Resource -> stringResource(id, *args)
        is Plural -> pluralStringResource(id, count, count)
    }

    /** Para usar fuera de la composición (p. ej. al mostrar un snackbar). */
    fun asString(resources: Resources): String = when (this) {
        is Dynamic -> value
        is Resource -> resources.getString(id, *args)
        is Plural -> resources.getQuantityString(id, count, count)
    }
}

fun DataError.toUiText(): UiText = when (this) {
    DataError.Network.NO_INTERNET -> UiText.Resource(R.string.error_no_internet)
    DataError.Network.REQUEST_TIMEOUT -> UiText.Resource(R.string.error_timeout)
    DataError.Network.SERVER_ERROR -> UiText.Resource(R.string.error_server)
    DataError.Network.TOO_MANY_REQUESTS -> UiText.Resource(R.string.error_too_many_requests)
    DataError.Local.DISK_FULL -> UiText.Resource(R.string.error_disk_full)
    else -> UiText.Resource(R.string.error_unknown)
}
