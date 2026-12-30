package pe.fpc.campanas.feature.records.di

import org.koin.core.module.dsl.viewModel
import org.koin.dsl.module
import pe.fpc.campanas.feature.records.ParticipantViewModel
import pe.fpc.campanas.feature.records.ParticipantsViewModel

val recordsModule = module {
    viewModel { params -> ParticipantsViewModel(params.getOrNull(), get(), get(), get(), get()) }
    viewModel { params -> ParticipantViewModel(params.get(), get(), get(), get(), get()) }
}
