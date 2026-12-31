package pe.fpc.campanas.feature.campaigns.di

import org.koin.core.module.dsl.viewModel
import org.koin.dsl.module
import pe.fpc.campanas.feature.campaigns.home.HomeViewModel
import pe.fpc.campanas.feature.campaigns.list.CampaignDetailViewModel
import pe.fpc.campanas.feature.campaigns.list.CampaignsViewModel
import pe.fpc.campanas.feature.campaigns.sync.AccountViewModel
import pe.fpc.campanas.feature.campaigns.sync.DaySummaryViewModel
import pe.fpc.campanas.feature.campaigns.sync.SyncViewModel

val campaignsModule = module {
    viewModel { HomeViewModel(get(), get(), get(), get(), get(), get(), get()) }
    viewModel { CampaignsViewModel(get(), get(), get()) }
    viewModel { params -> CampaignDetailViewModel(params.get(), get(), get(), get(), get()) }
    viewModel { SyncViewModel(get(), get(), get()) }
    viewModel { DaySummaryViewModel(get(), get(), get(), get()) }
    viewModel { AccountViewModel(get(), get(), get(), get()) }
}
