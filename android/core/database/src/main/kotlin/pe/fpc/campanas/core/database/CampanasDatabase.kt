package pe.fpc.campanas.core.database

import androidx.room.AutoMigration
import androidx.room.Database
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import pe.fpc.campanas.core.database.dao.CatalogDao
import pe.fpc.campanas.core.database.dao.RecordDao
import pe.fpc.campanas.core.database.dao.WorkdayDao
import pe.fpc.campanas.core.database.entity.CampaignEntity
import pe.fpc.campanas.core.database.entity.CancerTypeEntity
import pe.fpc.campanas.core.database.entity.ConsentTemplateEntity
import pe.fpc.campanas.core.database.entity.RecordEntity
import pe.fpc.campanas.core.database.entity.SurveyEntity
import pe.fpc.campanas.core.database.entity.WorkdayEntity

@Database(
    entities = [
        CampaignEntity::class,
        CancerTypeEntity::class,
        SurveyEntity::class,
        WorkdayEntity::class,
        RecordEntity::class,
        ConsentTemplateEntity::class,
    ],
    version = 5,
    exportSchema = true,
    autoMigrations = [AutoMigration(from = 1, to = 2)],
)
@TypeConverters(Converters::class)
abstract class CampanasDatabase : RoomDatabase() {
    companion object {
        /**
         * v2 → v3: actividades, documento, resultado por prueba, padrón y edición por sección.
         * Solo agrega columnas: los registros sin enviar se conservan (D07, D09).
         */
        val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                listOf(
                    "ALTER TABLE campaigns ADD COLUMN startDate TEXT",
                    "ALTER TABLE campaigns ADD COLUMN endDate TEXT",
                    "ALTER TABLE campaigns ADD COLUMN activities TEXT NOT NULL DEFAULT '[]'",
                    "ALTER TABLE records ADD COLUMN activityId TEXT",
                    "ALTER TABLE records ADD COLUMN documentType TEXT NOT NULL DEFAULT 'DNI'",
                    "ALTER TABLE records ADD COLUMN guardianRelationship TEXT",
                    "ALTER TABLE records ADD COLUMN examResults TEXT NOT NULL DEFAULT '{}'",
                    "ALTER TABLE records ADD COLUMN examResultOrigins TEXT NOT NULL DEFAULT '{}'",
                    "ALTER TABLE records ADD COLUMN origin TEXT NOT NULL DEFAULT 'APP'",
                    "ALTER TABLE records ADD COLUMN registeredByName TEXT",
                    "ALTER TABLE records ADD COLUMN updatedByName TEXT",
                    "ALTER TABLE records ADD COLUMN sectionVersions TEXT NOT NULL DEFAULT '{}'",
                    "ALTER TABLE records ADD COLUMN dirtySections TEXT NOT NULL DEFAULT '[]'",
                    "ALTER TABLE records ADD COLUMN uploaded INTEGER NOT NULL DEFAULT 0",
                    "ALTER TABLE records ADD COLUMN locks TEXT NOT NULL DEFAULT '{}'",
                    "ALTER TABLE records ADD COLUMN findings TEXT NOT NULL DEFAULT '[]'",
                    "ALTER TABLE records ADD COLUMN missingForSepa TEXT NOT NULL DEFAULT '[]'",
                    "ALTER TABLE records ADD COLUMN syncError TEXT",
                    "ALTER TABLE records ADD COLUMN conflict TEXT",
                    // Lo ya subido lo conoce el servidor: sus ediciones irán por sección.
                    "UPDATE records SET uploaded = 1 WHERE syncState = 'SYNCED'",
                    // Las campañas sin actividades se tratan como una sola actividad hasta
                    // la próxima descarga: se puede seguir registrando sin señal.
                ).forEach(db::execSQL)
            }
        }

        /** v3 → v4: ventana de acceso por campaña, sorteo y puntaje de encuestas, test grupal. */
        val MIGRATION_3_4 = object : Migration(3, 4) {
            override fun migrate(db: SupportSQLiteDatabase) {
                listOf(
                    "ALTER TABLE campaigns ADD COLUMN accessFrom TEXT",
                    "ALTER TABLE campaigns ADD COLUMN accessUntil TEXT",
                    "ALTER TABLE campaigns ADD COLUMN groupTestMax INTEGER",
                    "ALTER TABLE surveys ADD COLUMN questionsToApply INTEGER NOT NULL DEFAULT 0",
                    "ALTER TABLE records ADD COLUMN surveyQuestionIds TEXT NOT NULL DEFAULT '[]'",
                    "ALTER TABLE records ADD COLUMN groupTestPre INTEGER",
                    "ALTER TABLE records ADD COLUMN groupTestPost INTEGER",
                ).forEach(db::execSQL)
            }
        }

        /** v4 → v5: relación del contacto secundario y código de campaña (coordinador). */
        val MIGRATION_4_5 = object : Migration(4, 5) {
            override fun migrate(db: SupportSQLiteDatabase) {
                listOf(
                    "ALTER TABLE records ADD COLUMN extraContactRelation TEXT",
                    "ALTER TABLE campaigns ADD COLUMN accessCode TEXT",
                ).forEach(db::execSQL)
            }
        }
    }

    abstract fun catalogDao(): CatalogDao
    abstract fun workdayDao(): WorkdayDao
    abstract fun recordDao(): RecordDao
}
