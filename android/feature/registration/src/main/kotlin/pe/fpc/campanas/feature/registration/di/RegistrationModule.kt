package pe.fpc.campanas.feature.registration.di

import org.koin.android.ext.koin.androidContext
import org.koin.core.module.dsl.viewModel
import org.koin.dsl.module
import pe.fpc.campanas.feature.registration.PngSignatureEncoder
import pe.fpc.campanas.feature.registration.RegistrationViewModel
import pe.fpc.campanas.feature.registration.SignatureEncoder
import pe.fpc.campanas.feature.registration.audio.AndroidAudioPlayer
import pe.fpc.campanas.feature.registration.audio.AndroidAudioRecorder
import pe.fpc.campanas.feature.registration.audio.AudioPlayer
import pe.fpc.campanas.feature.registration.audio.AudioRecorder
import pe.fpc.campanas.feature.registration.edit.SectionEditViewModel
import pe.fpc.campanas.feature.registration.form.ObservationAudio

val registrationModule = module {
    factory<AudioRecorder> { AndroidAudioRecorder(androidContext()) }
    factory<AudioPlayer> { AndroidAudioPlayer() }
    factory<SignatureEncoder> { PngSignatureEncoder() }
    factory { ObservationAudio(get(), get(), get()) }
    viewModel { params ->
        RegistrationViewModel(
            args = params.get(),
            campaignRepository = get(),
            recordRepository = get(),
            workdayRepository = get(),
            authRepository = get(),
            syncRepository = get(),
            audio = get(),
            signatureEncoder = get(),
        )
    }
    viewModel { params ->
        SectionEditViewModel(
            args = params.get(),
            campaignRepository = get(),
            recordRepository = get(),
            syncRepository = get(),
            audio = get(),
            signatureEncoder = get(),
        )
    }
}
