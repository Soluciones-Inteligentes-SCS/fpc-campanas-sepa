package pe.fpc.campanas

import org.koin.core.context.GlobalContext
import pe.fpc.campanas.core.database.CampanasDatabase
import android.app.Application
import org.koin.android.ext.koin.androidContext
import org.koin.core.context.startKoin
import pe.fpc.campanas.core.data.di.dataModule
import pe.fpc.campanas.core.data.time.TrustedClock
import pe.fpc.campanas.core.database.di.databaseModule
import pe.fpc.campanas.di.appModule
import pe.fpc.campanas.feature.auth.di.authModule
import pe.fpc.campanas.feature.campaigns.di.campaignsModule
import pe.fpc.campanas.feature.contact.di.contactModule
import pe.fpc.campanas.feature.records.di.recordsModule
import pe.fpc.campanas.feature.registration.di.registrationModule

class CampanasApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Antes que cualquier repositorio lea la hora.
        TrustedClock.init(this)
        startKoin {
            androidContext(this@CampanasApp)
            modules(
                databaseModule,
                dataModule,
                appModule,
                authModule,
                campaignsModule,
                registrationModule,
                recordsModule,
                contactModule,
            )
        }
        // La base está cifrada: abrirla (derivar la clave) lleva cientos de ms. Se abre en paralelo
        // mientras se dibuja la primera pantalla, así Inicio la encuentra lista y no espera.
        Thread({ runCatching { GlobalContext.get().get<CampanasDatabase>().openHelper.writableDatabase } }, "db-warmup").start()
    }
}
