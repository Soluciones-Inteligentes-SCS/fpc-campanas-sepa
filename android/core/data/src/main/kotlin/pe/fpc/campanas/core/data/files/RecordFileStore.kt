package pe.fpc.campanas.core.data.files

import android.content.Context
import java.io.File

/**
 * Archivos de cada registro (firma PNG y audio m4a) en el almacenamiento interno de la
 * app, que otras apps no pueden leer.
 *
 * Pendiente (RNF-03): cifrarlos con AES-GCM y clave en Keystore (core:security).
 */
class RecordFileStore internal constructor(context: Context) {
    private val root = File(context.filesDir, "records")

    private fun dir(recordId: String) = File(root, recordId).apply { mkdirs() }

    /** Archivo nuevo por firma: volver a firmar no pisa la anterior hasta guardar. */
    fun newSignatureFile(recordId: String): File = File(dir(recordId), "signature-${System.currentTimeMillis()}.png")

    /** Archivo nuevo para grabar; cada grabación usa uno distinto para no pisar la anterior. */
    fun newAudioFile(recordId: String): File = File(dir(recordId), "audio-${System.currentTimeMillis()}.m4a")

    fun read(path: String): ByteArray? = File(path).takeIf { it.isFile }?.readBytes()

    fun delete(path: String) {
        File(path).delete()
    }

    /** Espacio libre en bytes del almacenamiento interno (RNF-06). */
    fun freeBytes(): Long = root.apply { mkdirs() }.usableSpace
}
