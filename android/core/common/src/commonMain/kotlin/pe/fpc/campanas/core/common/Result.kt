package pe.fpc.campanas.core.common

/** Marca de los errores esperados. Los fallos de negocio se modelan como valores. */
interface Error

sealed interface Result<out D, out E : Error> {
    data class Success<out D>(val data: D) : Result<D, Nothing>
    data class Failure<out E : pe.fpc.campanas.core.common.Error>(val error: E) : Result<Nothing, E>
}

typealias EmptyResult<E> = Result<Unit, E>

inline fun <T, E : Error, R> Result<T, E>.map(transform: (T) -> R): Result<R, E> = when (this) {
    is Result.Failure -> this
    is Result.Success -> Result.Success(transform(data))
}

inline fun <T, E : Error> Result<T, E>.onSuccess(action: (T) -> Unit): Result<T, E> {
    if (this is Result.Success) action(data)
    return this
}

inline fun <T, E : Error> Result<T, E>.onFailure(action: (E) -> Unit): Result<T, E> {
    if (this is Result.Failure) action(error)
    return this
}

inline fun <T, E : Error, F : Error> Result<T, E>.mapError(transform: (E) -> F): Result<T, F> = when (this) {
    is Result.Failure -> Result.Failure(transform(error))
    is Result.Success -> this
}

fun <T, E : Error> Result<T, E>.asEmptyResult(): EmptyResult<E> = map { }
