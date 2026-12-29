package pe.fpc.campanas.feature.auth.di

import org.koin.core.module.dsl.viewModel
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module
import pe.fpc.campanas.feature.auth.login.LoginViewModel
import pe.fpc.campanas.feature.auth.pin.PinViewModel

val authModule = module {
    viewModelOf(::LoginViewModel)
    viewModel { params -> PinViewModel(mode = params.get(), authRepository = get()) }
}
