package pe.fpc.campanas.core.data.repository

import kotlinx.coroutines.flow.Flow
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Error
import pe.fpc.campanas.core.common.asEmptyResult
import pe.fpc.campanas.core.common.onSuccess
import pe.fpc.campanas.core.data.snapshot.ScreenSnapshotStore
import pe.fpc.campanas.core.data.remote.AuthRemoteDataSource
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.database.dao.RecordDao
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.model.UserRole
import kotlin.time.Instant

sealed interface AuthError : Error {
    data object InvalidCredentials : AuthError
    data object AccountDisabled : AuthError
    data object AccountOutOfPeriod : AuthError
    data object MobileAccessDisabled : AuthError
    data object AccessCodeRequired : AuthError
    data object AccessCodeInvalid : AuthError
    data class NotAssigned(val campaignName: String?) : AuthError
    data class OutsideWindow(val campaignName: String?, val validFrom: String?, val validUntil: String?) : AuthError
    data class TooManyAttempts(val retryAfterSec: Int?) : AuthError
    data class Network(val error: DataError.Network) : AuthError
}

interface AuthRepository {
    /** Usuario con sesión, o `null`. Funciona sin red (RF-03). */
    val currentUser: Flow<User?>

    /**
     * Hasta cuándo puede usar la app sin señal (fin de su ventana o de su periodo de
     * activación). `null`: sin límite.
     */
    val accessUntil: Flow<Instant?>

    /**
     * Ingreso con usuario, contraseña y el código de la campaña. Todos los roles entran:
     * administrador siempre sin código ni límite; coordinador también, salvo que la web lo
     * limite; promotor con el código, salvo acceso permanente. Necesita señal; después la sesión
     * queda abierta en el teléfono hasta que termine su acceso o cierre sesión.
     */
    suspend fun login(email: String, password: String, accessCode: String?): EmptyResult<AuthError>

    /**
     * Cierra la sesión (F-04). Los registros pendientes se conservan y suben
     * cuando el mismo usuario vuelva a ingresar (D07). El padrón de otros se borra del teléfono.
     */
    suspend fun logout()
}

internal class DefaultAuthRepository(
    private val remote: AuthRemoteDataSource,
    private val session: SessionStorage,
    private val recordDao: RecordDao,
    private val snapshots: ScreenSnapshotStore,
) : AuthRepository {

    override val currentUser: Flow<User?> = session.user
    override val accessUntil: Flow<Instant?> = session.accessUntil

    override suspend fun login(email: String, password: String, accessCode: String?): EmptyResult<AuthError> =
        remote.login(email.trim(), password, accessCode?.trim()?.takeIf { it.isNotEmpty() })
            .onSuccess { dto ->
                TrustedClock.anchor(dto.serverTime)
                val user = User(
                    id = dto.user.id,
                    name = dto.user.name,
                    email = dto.user.email,
                    role = UserRole.fromWire(dto.user.role),
                )
                session.save(user, dto.accessToken, dto.refreshToken)
                session.setAccess(
                    permanent = dto.access?.permanent ?: false,
                    validUntil = dto.access?.validUntil?.let { runCatching { Instant.parse(it) }.getOrNull() },
                )
            }
            .asEmptyResult()

    override suspend fun logout() {
        val user = session.currentUser()
        val refresh = session.refreshToken()
        if (refresh != null) remote.logout(refresh)
        // Privacidad: el padrón ajeno sin cambios locales no queda en el teléfono.
        recordDao.deleteAll(recordDao.cleanRosterIds(user?.id.orEmpty()))
        // Lo último que mostraba Inicio era de esta persona: no debe verlo quien ingrese después.
        snapshots.clear()
        session.clear()
    }
}

/** Valores del backend: PROMOTER | COORDINADOR | ADMINISTRADOR. */
private fun UserRole.Companion.fromWire(value: String): UserRole = when (value) {
    "COORDINADOR" -> UserRole.COORDINATOR
    "ADMINISTRADOR" -> UserRole.ADMINISTRATOR
    else -> UserRole.PROMOTER
}
