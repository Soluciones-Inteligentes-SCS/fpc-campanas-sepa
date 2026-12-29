package pe.fpc.campanas.feature.contact.di

import org.koin.core.module.dsl.viewModel
import org.koin.dsl.module
import pe.fpc.campanas.feature.contact.FollowUpViewModel

val contactModule = module {
    viewModel { FollowUpViewModel(get(), get(), get(), get()) }
}
