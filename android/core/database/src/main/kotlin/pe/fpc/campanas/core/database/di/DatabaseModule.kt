package pe.fpc.campanas.core.database.di

import androidx.room.Room
import org.koin.android.ext.koin.androidContext
import org.koin.dsl.module
import pe.fpc.campanas.core.database.CampanasDatabase

val databaseModule = module {
    single {
        Room.databaseBuilder(androidContext(), CampanasDatabase::class.java, "campanas.db")
            .openHelperFactory(EncryptedDatabase())
            .addMigrations(CampanasDatabase.MIGRATION_2_3, CampanasDatabase.MIGRATION_3_4, CampanasDatabase.MIGRATION_4_5)
            .build()
    }
    single { get<CampanasDatabase>().catalogDao() }
    single { get<CampanasDatabase>().workdayDao() }
    single { get<CampanasDatabase>().recordDao() }
}
