package pe.fpc.campanas.core.database.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow
import pe.fpc.campanas.core.database.entity.CampaignEntity
import pe.fpc.campanas.core.database.entity.CancerTypeEntity
import pe.fpc.campanas.core.database.entity.ConsentTemplateEntity
import pe.fpc.campanas.core.database.entity.SurveyEntity

@Dao
abstract class CatalogDao {
    @Query("SELECT * FROM campaigns ORDER BY position")
    abstract fun observeCampaigns(): Flow<List<CampaignEntity>>

    @Query("SELECT * FROM cancer_types ORDER BY position")
    abstract fun observeCancerTypes(): Flow<List<CancerTypeEntity>>

    @Query("SELECT * FROM surveys")
    abstract fun observeSurveys(): Flow<List<SurveyEntity>>

    @Query("SELECT * FROM consent_templates")
    abstract fun observeConsentTemplates(): Flow<List<ConsentTemplateEntity>>

    /**
     * Reemplaza lo descargado. Las campañas que ya no están asignadas desaparecen; los
     * registros hechos en ellas viven en otras tablas y no se tocan.
     */
    @Transaction
    open suspend fun replaceAll(
        campaigns: List<CampaignEntity>,
        cancerTypes: List<CancerTypeEntity>,
        surveys: List<SurveyEntity>,
        consentTemplates: List<ConsentTemplateEntity>,
    ) {
        deleteCampaigns()
        deleteCancerTypes()
        deleteSurveys()
        deleteConsentTemplates()
        insertCampaigns(campaigns)
        insertCancerTypes(cancerTypes)
        insertSurveys(surveys)
        insertConsentTemplates(consentTemplates)
    }

    @Query("DELETE FROM campaigns") protected abstract suspend fun deleteCampaigns()
    @Query("DELETE FROM cancer_types") protected abstract suspend fun deleteCancerTypes()
    @Query("DELETE FROM surveys") protected abstract suspend fun deleteSurveys()
    @Query("DELETE FROM consent_templates") protected abstract suspend fun deleteConsentTemplates()
    @Insert protected abstract suspend fun insertCampaigns(items: List<CampaignEntity>)
    @Insert protected abstract suspend fun insertCancerTypes(items: List<CancerTypeEntity>)
    @Insert protected abstract suspend fun insertSurveys(items: List<SurveyEntity>)
    @Insert protected abstract suspend fun insertConsentTemplates(items: List<ConsentTemplateEntity>)
}
