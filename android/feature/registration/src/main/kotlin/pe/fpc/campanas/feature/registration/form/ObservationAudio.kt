package pe.fpc.campanas.feature.registration.form

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import pe.fpc.campanas.core.data.repository.RecordRepository
import pe.fpc.campanas.core.model.AudioNote
import pe.fpc.campanas.feature.registration.audio.AudioPlayer
import pe.fpc.campanas.feature.registration.audio.AudioRecorder
import java.io.File

data class AudioUi(val recording: Boolean = false, val playing: Boolean = false, val failed: Boolean = false)

/**
 * Nota de voz de la observación (opcional, QM-07). Graba en un archivo nuevo; el anterior se
 * borra solo al guardar, para poder cancelar.
 */
class ObservationAudio(
    private val recorder: AudioRecorder,
    private val player: AudioPlayer,
    private val records: RecordRepository,
    private val now: () -> Long = System::currentTimeMillis,
) {
    private val _state = MutableStateFlow(AudioUi())
    val state: StateFlow<AudioUi> = _state.asStateFlow()

    private var path: String? = null
    private var startedAt = 0L

    /** Archivos creados en esta pantalla (se borran si se cancela). */
    val created = mutableListOf<String>()

    fun start(recordId: String, onLimit: () -> Unit): Boolean {
        player.stop()
        val target = records.newAudioPath(recordId)
        val ok = recorder.start(target, onLimit)
        _state.value = AudioUi(recording = ok, failed = !ok)
        if (ok) {
            path = target
            startedAt = now()
            created += target
        }
        return ok
    }

    /** Detiene y devuelve la nota, o `null` si quedó vacía. */
    fun stop(): AudioNote? {
        if (!_state.value.recording) return null
        recorder.stop()
        _state.update { it.copy(recording = false) }
        val target = path ?: return null
        path = null
        val duration = now() - startedAt
        val file = File(target)
        if (!file.exists() || file.length() == 0L || duration < 500) {
            records.deleteFile(target)
            return null
        }
        return AudioNote(target, duration)
    }

    fun play(audio: AudioNote) {
        if (_state.value.playing) {
            player.stop()
            _state.update { it.copy(playing = false) }
            return
        }
        val ok = player.play(audio.path) { _state.update { it.copy(playing = false) } }
        _state.update { it.copy(playing = ok) }
    }

    fun release() {
        recorder.stop()
        player.stop()
    }

    fun discardCreated(keep: String?) {
        created.filter { it != keep }.forEach(records::deleteFile)
        created.clear()
    }
}
