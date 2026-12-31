package pe.fpc.campanas.core.data.snapshot

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/**
 * Copia pequeña de lo que mostraba una pantalla, para dibujarla al instante al abrir la app y
 * luego reemplazarla con los datos reales («stale-while-revalidate», como hacen las apps
 * grandes). La base está cifrada y abrirla lleva tiempo; esto se lee en ~1 ms.
 *
 * Privacidad: guardar aquí solo lo que no es sensible (nombres de campañas, conteos, el nombre
 * de quien usa la app). Nunca datos de participantes: esos quedan solo en la base cifrada. Se
 * borra al cerrar sesión, así otra persona no ve lo del usuario anterior.
 */
class ScreenSnapshotStore internal constructor(context: Context) {

    private val dir = File(context.noBackupFilesDir, "snapshots")

    /** Lectura inmediata (archivo de pocos KB): se usa como estado inicial de la pantalla. */
    fun read(name: String): String? = runCatching { file(name).takeIf { it.exists() }?.readText() }.getOrNull()

    suspend fun write(name: String, text: String) {
        withContext(Dispatchers.IO) {
            runCatching {
                dir.mkdirs()
                // Escribir aparte y renombrar: si la app se cierra a medias no queda un archivo roto.
                val tmp = File(dir, "$name.tmp")
                tmp.writeText(text)
                tmp.renameTo(file(name))
            }
        }
    }

    suspend fun clear() {
        withContext(Dispatchers.IO) { runCatching { dir.deleteRecursively() } }
    }

    private fun file(name: String) = File(dir, "$name.json")
}
