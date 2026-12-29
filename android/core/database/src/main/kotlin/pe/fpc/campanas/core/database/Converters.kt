package pe.fpc.campanas.core.database

import androidx.room.TypeConverter
import kotlinx.serialization.json.Json
import pe.fpc.campanas.core.database.entity.ActivityColumn
import pe.fpc.campanas.core.database.entity.ConflictColumn
import pe.fpc.campanas.core.database.entity.ExamColumn
import pe.fpc.campanas.core.database.entity.FindingColumn
import pe.fpc.campanas.core.database.entity.QuestionColumn

// Las colecciones de solo lectura que bajan con el catálogo se guardan como JSON.
internal class Converters {
    private val json = Json { ignoreUnknownKeys = true }

    @TypeConverter fun fromStringList(value: List<String>): String = json.encodeToString(value)
    @TypeConverter fun toStringList(value: String): List<String> = json.decodeFromString(value)

    @TypeConverter fun fromStringListMap(value: Map<String, List<String>>): String = json.encodeToString(value)
    @TypeConverter fun toStringListMap(value: String): Map<String, List<String>> = json.decodeFromString(value)

    @TypeConverter fun fromStringMap(value: Map<String, String>): String = json.encodeToString(value)
    @TypeConverter fun toStringMap(value: String): Map<String, String> = json.decodeFromString(value)

    @TypeConverter fun fromExams(value: List<ExamColumn>): String = json.encodeToString(value)
    @TypeConverter fun toExams(value: String): List<ExamColumn> = json.decodeFromString(value)

    @TypeConverter fun fromIntMap(value: Map<String, Int>): String = json.encodeToString(value)
    @TypeConverter fun toIntMap(value: String): Map<String, Int> = json.decodeFromString(value)

    @TypeConverter fun fromActivities(value: List<ActivityColumn>): String = json.encodeToString(value)
    @TypeConverter fun toActivities(value: String): List<ActivityColumn> = json.decodeFromString(value)

    @TypeConverter fun fromFindings(value: List<FindingColumn>): String = json.encodeToString(value)
    @TypeConverter fun toFindings(value: String): List<FindingColumn> = json.decodeFromString(value)

    @TypeConverter fun fromConflict(value: ConflictColumn?): String? = value?.let { json.encodeToString(it) }
    @TypeConverter fun toConflict(value: String?): ConflictColumn? = value?.let { json.decodeFromString(it) }

    @TypeConverter fun fromQuestions(value: List<QuestionColumn>): String = json.encodeToString(value)
    @TypeConverter fun toQuestions(value: String): List<QuestionColumn> = json.decodeFromString(value)
}
