package pe.fpc.campanas.core.data.time

import android.content.Context
import android.content.SharedPreferences
import android.os.SystemClock
import android.provider.Settings
import java.time.ZoneId
import kotlin.time.Clock
import kotlin.time.Instant

/**
 * Hora que la app usa para decidir si una campaña está abierta y para fechar los registros.
 * No depende del reloj que el promotor puede cambiar a mano:
 *
 * - Cada vez que habla con el servidor (login, renovación, descarga) guarda la hora del
 *   servidor junto con el reloj de arranque del teléfono (`elapsedRealtime`), que avanza solo
 *   y no se puede ajustar. Mientras el teléfono no se reinicie, la hora es la del servidor más
 *   lo transcurrido.
 * - Si se reinició sin señal, usa la hora del teléfono, pero nunca una anterior a la última
 *   conocida: atrasar el reloj no reabre una campaña cerrada.
 * - El servidor marca las fichas con la hora adelantada o fuera de la ventana (alertaAcceso).
 *
 * Se guarda en preferencias propias (lectura síncrona). Antes de [init], usa el reloj del
 * sistema (tests y vistas previas).
 */
object TrustedClock : Clock {
    private var prefs: SharedPreferences? = null
    private var context: Context? = null
    @Volatile private var lastSaved = 0L

    fun init(appContext: Context) {
        context = appContext.applicationContext
        prefs = appContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        lastSaved = prefs?.getLong(LAST_TRUSTED, 0L) ?: 0L
    }

    /** Ancla la hora con la del servidor (ISO-8601). */
    fun anchor(serverTime: String?) {
        val server = serverTime?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return
        anchor(server)
    }

    fun anchor(server: Instant) {
        val p = prefs ?: return
        val ms = server.toEpochMilliseconds()
        p.edit()
            .putLong(ANCHOR_SERVER, ms)
            .putLong(ANCHOR_ELAPSED, SystemClock.elapsedRealtime())
            .putInt(ANCHOR_BOOT, bootCount())
            // La hora del servidor manda, aunque sea anterior a la guardada.
            .putLong(LAST_TRUSTED, ms)
            .apply()
        lastSaved = ms
    }

    /** `true` si la hora sale del servidor (mismo arranque desde el último contacto). */
    val isAnchored: Boolean
        get() {
            val p = prefs ?: return false
            return p.contains(ANCHOR_SERVER) && p.getInt(ANCHOR_BOOT, -1) == bootCount() &&
                SystemClock.elapsedRealtime() >= p.getLong(ANCHOR_ELAPSED, Long.MAX_VALUE)
        }

    override fun now(): Instant {
        val p = prefs ?: return Clock.System.now()
        val wall = System.currentTimeMillis()
        val ms = if (isAnchored) {
            p.getLong(ANCHOR_SERVER, wall) + (SystemClock.elapsedRealtime() - p.getLong(ANCHOR_ELAPSED, 0L))
        } else {
            maxOf(wall, lastSaved)
        }
        // Se guarda de a ratos: basta para que atrasar el reloj no sirva.
        if (ms - lastSaved > SAVE_EVERY_MS) {
            lastSaved = ms
            p.edit().putLong(LAST_TRUSTED, ms).apply()
        }
        return Instant.fromEpochMilliseconds(ms)
    }

    /** Diferencia entre la hora del teléfono y la confiable; positiva si el teléfono va adelantado. */
    fun phoneSkewMs(): Long = System.currentTimeMillis() - now().toEpochMilliseconds()

    /** Fecha de hoy (`YYYY-MM-DD`) según la hora confiable, en la zona del teléfono. */
    fun today(): String =
        java.time.Instant.ofEpochMilli(now().toEpochMilliseconds()).atZone(ZoneId.systemDefault()).toLocalDate().toString()

    private fun bootCount(): Int = context?.let {
        runCatching { Settings.Global.getInt(it.contentResolver, Settings.Global.BOOT_COUNT) }.getOrNull()
    } ?: -1

    private const val FILE = "trusted_clock"
    private const val ANCHOR_SERVER = "anchor_server_ms"
    private const val ANCHOR_ELAPSED = "anchor_elapsed_ms"
    private const val ANCHOR_BOOT = "anchor_boot"
    private const val LAST_TRUSTED = "last_trusted_ms"
    private const val SAVE_EVERY_MS = 60_000L
}
