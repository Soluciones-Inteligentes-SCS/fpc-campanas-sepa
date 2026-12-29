package pe.fpc.campanas.core.database.di

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.sqlite.db.SupportSQLiteOpenHelper
import net.zetetic.database.DatabaseErrorHandler
import net.zetetic.database.sqlcipher.SQLiteDatabase
import net.zetetic.database.sqlcipher.SupportOpenHelperFactory
import java.io.DataInputStream
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

private const val ALIAS = "campanas.db.key"
private const val TRANSFORMATION = "AES/GCM/NoPadding"

// Room construye el helper al inyectar el DAO. Diferir el trabajo hasta la primera consulta.
internal class EncryptedDatabase : SupportSQLiteOpenHelper.Factory {
    override fun create(configuration: SupportSQLiteOpenHelper.Configuration) = object : SupportSQLiteOpenHelper {
        override val databaseName = requireNotNull(configuration.name)
        private var wal = false
        private val helper = lazy {
            System.loadLibrary("sqlcipher")
            val context = configuration.context
            val file = context.getDatabasePath(databaseName)
            val plain = file.length() >= 16 && file.inputStream().use {
                val header = ByteArray(16)
                DataInputStream(it).readFully(header)
                header.contentEquals("SQLite format 3\u0000".toByteArray())
            }
            val password = password(context, plain || !file.exists() || file.length() == 0L)
            if (plain) encryptExisting(file, password)
            SupportOpenHelperFactory(password, null, wal).create(configuration)
        }
        override val readableDatabase get() = helper.value.readableDatabase
        override val writableDatabase get() = helper.value.writableDatabase
        override fun setWriteAheadLoggingEnabled(enabled: Boolean) {
            wal = enabled
            if (helper.isInitialized()) helper.value.setWriteAheadLoggingEnabled(enabled)
        }
        override fun close() {
            if (helper.isInitialized()) helper.value.close()
        }
    }
}

private fun password(context: Context, canCreate: Boolean): ByteArray {
    val prefs = context.getSharedPreferences(ALIAS, Context.MODE_PRIVATE)
    val wrapped = prefs.getString("wrapped", null)
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val cipher = Cipher.getInstance(TRANSFORMATION)
    if (wrapped != null) {
        val key = store.getKey(ALIAS, null) as SecretKey
        val iv = Base64.decode(requireNotNull(prefs.getString("iv", null)), Base64.NO_WRAP)
        cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, iv))
        return cipher.doFinal(Base64.decode(wrapped, Base64.NO_WRAP))
    }
    check(canCreate) { "Falta la clave de la base local" }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    generator.init(
        KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build(),
    )
    cipher.init(Cipher.ENCRYPT_MODE, generator.generateKey())
    val password = Base64.encode(ByteArray(32).also { SecureRandom().nextBytes(it) }, Base64.NO_WRAP)
    check(
        prefs.edit()
            .putString("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
            .putString("wrapped", Base64.encodeToString(cipher.doFinal(password), Base64.NO_WRAP))
            .commit(),
    )
    return password
}

// No sustituir la base anterior hasta comprobar la copia. Room migrará su versión al abrirla.
private fun encryptExisting(file: File, password: ByteArray) {
    val temp = File(file.parentFile, file.name + ".encrypted")
    val preserve = DatabaseErrorHandler { _, error -> throw error }
    android.database.sqlite.SQLiteDatabase.deleteDatabase(temp)
    try {
        check(temp.createNewFile())
        val version = SQLiteDatabase.openDatabase(
            file.path, byteArrayOf(), null, SQLiteDatabase.OPEN_READWRITE, preserve, null,
        ).use { db ->
            db.rawQuery("PRAGMA journal_mode=DELETE", null).use {
                check(it.moveToFirst() && it.getString(0).equals("delete", ignoreCase = true))
            }
            db.execSQL("ATTACH DATABASE ? AS encrypted KEY ?", arrayOf(temp.path, password.toString(Charsets.UTF_8)))
            db.rawQuery("SELECT sqlcipher_export('encrypted')", null).use { check(it.moveToFirst()) }
            db.execSQL("PRAGMA encrypted.user_version = ${db.version}")
            db.execSQL("DETACH DATABASE encrypted")
            db.version
        }
        SQLiteDatabase.openDatabase(temp.path, password, null, SQLiteDatabase.OPEN_READONLY, preserve, null).use { db ->
            check(db.version == version)
            db.rawQuery("PRAGMA integrity_check", null).use { check(it.moveToFirst() && it.getString(0) == "ok") }
        }
        Files.move(temp.toPath(), file.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
    } finally {
        android.database.sqlite.SQLiteDatabase.deleteDatabase(temp)
    }
}
