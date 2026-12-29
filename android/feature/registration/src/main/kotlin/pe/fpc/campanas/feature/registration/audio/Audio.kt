package pe.fpc.campanas.feature.registration.audio

import android.content.Context
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.os.Build

/** Grabación de la observación: AAC mono en m4a, máximo 5 minutos (RF-28). */
interface AudioRecorder {
    /** Empieza a grabar en [path]. [onLimitReached] se llama si se llega al máximo. */
    fun start(path: String, onLimitReached: () -> Unit): Boolean

    fun stop()
}

interface AudioPlayer {
    fun play(path: String, onCompletion: () -> Unit): Boolean
    fun stop()
}

const val MAX_AUDIO_MS = 5 * 60 * 1000

internal class AndroidAudioRecorder(private val context: Context) : AudioRecorder {
    private var recorder: MediaRecorder? = null

    override fun start(path: String, onLimitReached: () -> Unit): Boolean {
        stop()
        val r = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(context) else @Suppress("DEPRECATION") MediaRecorder()
        return try {
            r.setAudioSource(MediaRecorder.AudioSource.MIC)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioChannels(1)
            r.setAudioSamplingRate(22_050)
            r.setAudioEncodingBitRate(48_000)
            r.setMaxDuration(MAX_AUDIO_MS)
            r.setOnInfoListener { _, what, _ ->
                if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) onLimitReached()
            }
            r.setOutputFile(path)
            r.prepare()
            r.start()
            recorder = r
            true
        } catch (e: Exception) {
            // Micrófono ocupado o sin permiso: se informa a la UI y se sigue con texto.
            r.release()
            false
        }
    }

    override fun stop() {
        val r = recorder ?: return
        recorder = null
        try {
            r.stop()
        } catch (_: RuntimeException) {
            // stop() falla si se detiene apenas iniciado; el archivo queda vacío y se descarta.
        } finally {
            r.release()
        }
    }
}

internal class AndroidAudioPlayer : AudioPlayer {
    private var player: MediaPlayer? = null

    override fun play(path: String, onCompletion: () -> Unit): Boolean {
        stop()
        return try {
            player = MediaPlayer().apply {
                setDataSource(path)
                setOnCompletionListener {
                    stop()
                    onCompletion()
                }
                prepare()
                start()
            }
            true
        } catch (e: Exception) {
            stop()
            false
        }
    }

    override fun stop() {
        player?.release()
        player = null
    }
}
