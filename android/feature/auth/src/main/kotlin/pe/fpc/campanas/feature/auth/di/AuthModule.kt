package pe.fpc.campanas.feature.auth.di

import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module
import pe.fpc.campanas.feature.auth.login.LoginViewModel

val authModule = module {
    viewModelOf(::LoginViewModel)
}
