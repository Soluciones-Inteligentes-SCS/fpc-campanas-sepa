package pe.fpc.campanas.core.data.repository

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import pe.fpc.campanas.core.common.DataError
import pe.fpc.campanas.core.common.EmptyResult
import pe.fpc.campanas.core.common.Error
import pe.fpc.campanas.core.common.asEmptyResult
import pe.fpc.campanas.core.common.onSuccess
import pe.fpc.campanas.core.data.remote.AuthRemoteDataSource
import pe.fpc.campanas.core.data.session.SessionStorage
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.database.dao.RecordDao
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.model.UserRole
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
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

/** Estado del PIN en este arranque de la app. */
enum class LockState {
    /** Ingresó con el código y todavía no eligió su PIN. */
    NO_PIN,

    /** Tiene PIN y la app se acaba de abrir: hay que escribirlo. */
    LOCKED,
    UNLOCKED,
}

sealed interface PinCheck {
    data object Ok : PinCheck
    data class Wrong(val attemptsLeft: Int) : PinCheck

    /** Demasiados intentos: se cerró la sesión y hay que ingresar con el código. */
    data object SignedOut : PinCheck
}

interface AuthRepository {
    /** Usuario con sesión, o `null`. Funciona sin red (RF-03). */
    val currentUser: Flow<User?>

    val lock: Flow<LockState>

    /**
     * Hasta cuándo puede usar la app sin señal (fin de su ventana o de su periodo de
     * activación). `null`: sin límite.
     */
    val accessUntil: Flow<Instant?>

    /**
     * Ingreso con usuario, contraseña y el código de la campaña. Todos los roles entran:
     * administrador siempre sin código ni límite; coordinador también, salvo que la web lo
     * limite; promotor con el código, salvo acceso permanente. Necesita señal; después la app abre con el PIN.
     */
    suspend fun login(email: String, password: String, accessCode: String?): EmptyResult<AuthError>

    suspend fun createPin(pin: String)
    suspend fun unlock(pin: String): PinCheck

    /**
     * Cierra la sesión (F-04) y borra el PIN. Los registros pendientes se conservan y suben
     * cuando el mismo usuario vuelva a ingresar (D07). El padrón de otros se borra del teléfono.
     */
    suspend fun logout()
}

internal class DefaultAuthRepository(
    private val remote: AuthRemoteDataSource,
    private val session: SessionStorage,
    private val recordDao: RecordDao,
) : AuthRepository {

    /** El PIN se pide en cada arranque de la app: vive en memoria. */
    private val unlocked = MutableStateFlow(false)

    override val currentUser: Flow<User?> = session.user
    override val accessUntil: Flow<Instant?> = session.accessUntil

    override val lock: Flow<LockState> = combine(session.hasPin, unlocked) { hasPin, open ->
        when {
            !hasPin -> LockState.NO_PIN
            open -> LockState.UNLOCKED
            else -> LockState.LOCKED
        }
    }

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
                unlocked.value = true
            }
            .asEmptyResult()

    override suspend fun createPin(pin: String) {
        val salt = ByteArray(16).also(SecureRandom()::nextBytes)
        session.setPin(hash(pin, salt), Base64.getEncoder().encodeToString(salt))
        unlocked.value = true
    }

    override suspend fun unlock(pin: String): PinCheck {
        val (stored, salt, fails) = session.pin() ?: return PinCheck.SignedOut
        val ok = MessageDigest.isEqual(
            stored.toByteArray(),
            hash(pin, Base64.getDecoder().decode(salt)).toByteArray(),
        )
        if (ok) {
            session.setPinFails(0)
            unlocked.value = true
            return PinCheck.Ok
        }
        val next = fails + 1
        if (next >= MAX_PIN_FAILS) {
            logout()
            return PinCheck.SignedOut
        }
        session.setPinFails(next)
        return PinCheck.Wrong(MAX_PIN_FAILS - next)
    }

    override suspend fun logout() {
        val user = session.currentUser()
        val refresh = session.refreshToken()
        if (refresh != null) remote.logout(refresh)
        // Privacidad: el padrón ajeno sin cambios locales no queda en el teléfono.
        recordDao.deleteAll(recordDao.cleanRosterIds(user?.id.orEmpty()))
        session.clear()
        unlocked.value = false
    }

    private fun hash(pin: String, salt: ByteArray): String {
        val spec = PBEKeySpec(pin.toCharArray(), salt, PIN_ITERATIONS, 256)
        val key = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        return Base64.getEncoder().encodeToString(key)
    }

    private companion object {
        const val MAX_PIN_FAILS = 5
        const val PIN_ITERATIONS = 20_000
    }
}

/** Valores del backend: PROMOTER | COORDINADOR | ADMINISTRADOR. */
private fun UserRole.Companion.fromWire(value: String): UserRole = when (value) {
    "COORDINADOR" -> UserRole.COORDINATOR
    "ADMINISTRADOR" -> UserRole.ADMINISTRATOR
    else -> UserRole.PROMOTER
}
