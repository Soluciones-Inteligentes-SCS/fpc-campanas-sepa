package pe.fpc.campanas.di

import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.module
import pe.fpc.campanas.AppViewModel

val appModule = module {
    viewModelOf(::AppViewModel)
}
