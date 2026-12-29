package pe.fpc.campanas.core.data.session

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import pe.fpc.campanas.core.model.User
import pe.fpc.campanas.core.model.UserRole
import kotlin.time.Instant

/**
 * Sesión y metadatos de sincronización. La sesión se renueva sola con el token de renovación
 * (FM-02): solo se borra con un logout, que también borra el PIN (al volver a ingresar se pide
 * otra vez el código de la campaña).
 *
 * Pendiente (RNF-03): cifrar los tokens con una clave de Keystore (core:security).
 */
internal class SessionStorage(private val store: DataStore<Preferences>) {

    val user: Flow<User?> = store.data.map { prefs ->
        val id = prefs[USER_ID] ?: return@map null
        User(
            id = id,
            name = prefs[USER_NAME].orEmpty(),
            email = prefs[USER_EMAIL].orEmpty(),
            role = prefs[USER_ROLE]?.let { runCatching { UserRole.valueOf(it) }.getOrNull() } ?: UserRole.PROMOTER,
        )
    }

    val lastSyncAt: Flow<Instant?> = store.data.map { prefs ->
        prefs[LAST_SYNC]?.let(Instant::fromEpochMilliseconds)
    }

    suspend fun currentUser(): User? = user.first()

    suspend fun lastSyncAtNow(): Instant? = lastSyncAt.first()

    suspend fun save(user: User, accessToken: String, refreshToken: String) {
        store.edit { prefs ->
            prefs[USER_ID] = user.id
            prefs[USER_NAME] = user.name
            prefs[USER_EMAIL] = user.email
            prefs[USER_ROLE] = user.role.name
            prefs[ACCESS_TOKEN] = accessToken
            prefs[REFRESH_TOKEN] = refreshToken
            prefs.remove(SESSION_EXPIRED)
        }
    }

    /**
     * Identificador de esta instalación (no del hardware) para el campo `deviceId` de la
     * jornada. Se crea la primera vez y sobrevive al logout.
     */
    suspend fun deviceId(): String {
        store.data.first()[DEVICE_ID]?.let { return it }
        val id = java.util.UUID.randomUUID().toString()
        store.edit { prefs -> if (prefs[DEVICE_ID] == null) prefs[DEVICE_ID] = id }
        return store.data.first()[DEVICE_ID] ?: id
    }

    suspend fun accessToken(): String? = store.data.first()[ACCESS_TOKEN]

    suspend fun updateTokens(accessToken: String, refreshToken: String) {
        store.edit { prefs ->
            prefs[ACCESS_TOKEN] = accessToken
            prefs[REFRESH_TOKEN] = refreshToken
            prefs.remove(SESSION_EXPIRED)
        }
    }

    /**
     * La renovación falló: la cuenta fue desactivada o el token venció. La app sigue
     * funcionando sin conexión; solo el envío pide volver a ingresar.
     */
    val sessionExpired: Flow<Boolean> = store.data.map { it[SESSION_EXPIRED] == true }

    suspend fun setSessionExpired() {
        store.edit { it[SESSION_EXPIRED] = true }
    }

    /** Actividad elegida para registrar y el día en que se eligió (se pregunta una vez al día). */
    val workContext: Flow<Pair<String, String>?> = store.data.map { prefs ->
        val id = prefs[CONTEXT_ACTIVITY] ?: return@map null
        id to prefs[CONTEXT_DATE].orEmpty()
    }

    suspend fun setWorkContext(activityId: String, date: String) {
        store.edit {
            it[CONTEXT_ACTIVITY] = activityId
            it[CONTEXT_DATE] = date
        }
    }

    /** Último envío completo sin pendientes (para «Todo enviado · 14:32»). */
    val lastPushAt: Flow<Instant?> = store.data.map { prefs -> prefs[LAST_PUSH]?.let(Instant::fromEpochMilliseconds) }

    suspend fun setLastPush(at: Instant) {
        store.edit { it[LAST_PUSH] = at.toEpochMilliseconds() }
    }

    /** Última descarga del padrón. */
    val lastRosterAt: Flow<Instant?> = store.data.map { prefs -> prefs[LAST_ROSTER]?.let(Instant::fromEpochMilliseconds) }

    suspend fun setLastRoster(at: Instant) {
        store.edit { it[LAST_ROSTER] = at.toEpochMilliseconds() }
    }

    suspend fun refreshToken(): String? = store.data.first()[REFRESH_TOKEN]

    /** Hasta cuándo puede abrir la app sin señal; `null` = sin límite. */
    val accessUntil: Flow<Instant?> = store.data.map { prefs -> prefs[ACCESS_UNTIL]?.let(Instant::fromEpochMilliseconds) }

    suspend fun setAccess(permanent: Boolean, validUntil: Instant?) {
        store.edit { prefs ->
            prefs[ACCESS_PERMANENT] = permanent
            if (validUntil != null) prefs[ACCESS_UNTIL] = validUntil.toEpochMilliseconds() else prefs.remove(ACCESS_UNTIL)
        }
    }

    /* ---------- PIN local ---------- */

    val hasPin: Flow<Boolean> = store.data.map { it[PIN_HASH] != null }

    suspend fun pin(): Triple<String, String, Int>? {
        val prefs = store.data.first()
        val hash = prefs[PIN_HASH] ?: return null
        return Triple(hash, prefs[PIN_SALT].orEmpty(), prefs[PIN_FAILS] ?: 0)
    }

    suspend fun setPin(hash: String, salt: String) {
        store.edit { prefs ->
            prefs[PIN_HASH] = hash
            prefs[PIN_SALT] = salt
            prefs[PIN_FAILS] = 0
        }
    }

    suspend fun setPinFails(fails: Int) {
        store.edit { it[PIN_FAILS] = fails }
    }

    /**
     * Borra la sesión. Se conserva la fecha de la última sincronización: el catálogo sigue
     * en el teléfono.
     */
    suspend fun clear() {
        store.edit { prefs ->
            listOf(
                USER_ID, USER_NAME, USER_EMAIL, USER_ROLE, ACCESS_TOKEN, REFRESH_TOKEN, CONTEXT_ACTIVITY, CONTEXT_DATE,
                PIN_HASH, PIN_SALT,
            ).forEach { prefs.remove(it) }
            prefs.remove(PIN_FAILS)
            prefs.remove(ACCESS_PERMANENT)
            prefs.remove(ACCESS_UNTIL)
            prefs.remove(SESSION_EXPIRED)
            prefs.remove(LAST_ROSTER)
        }
    }

    suspend fun setLastSync(at: Instant) {
        store.edit { it[LAST_SYNC] = at.toEpochMilliseconds() }
    }

    private companion object {
        val USER_ID = stringPreferencesKey("user_id")
        val USER_NAME = stringPreferencesKey("user_name")
        val USER_EMAIL = stringPreferencesKey("user_email")
        val USER_ROLE = stringPreferencesKey("user_role")
        val ACCESS_TOKEN = stringPreferencesKey("access_token")
        val REFRESH_TOKEN = stringPreferencesKey("refresh_token")
        val LAST_SYNC = longPreferencesKey("last_sync_at")
        val DEVICE_ID = stringPreferencesKey("device_id")
        val SESSION_EXPIRED = booleanPreferencesKey("session_expired")
        val CONTEXT_ACTIVITY = stringPreferencesKey("context_activity")
        val CONTEXT_DATE = stringPreferencesKey("context_date")
        val LAST_PUSH = longPreferencesKey("last_push_at")
        val LAST_ROSTER = longPreferencesKey("last_roster_at")
        val ACCESS_PERMANENT = booleanPreferencesKey("access_permanent")
        val ACCESS_UNTIL = longPreferencesKey("access_until")
        val PIN_HASH = stringPreferencesKey("pin_hash")
        val PIN_SALT = stringPreferencesKey("pin_salt")
        val PIN_FAILS = intPreferencesKey("pin_fails")
    }
}
