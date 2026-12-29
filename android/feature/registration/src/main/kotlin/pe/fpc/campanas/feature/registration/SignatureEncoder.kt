package pe.fpc.campanas.feature.registration

import android.graphics.Bitmap
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream

/** Convierte la firma a PNG con fondo transparente. */
interface SignatureEncoder {
    suspend fun encode(signature: ImageBitmap): ByteArray
}

internal class PngSignatureEncoder : SignatureEncoder {
    override suspend fun encode(signature: ImageBitmap): ByteArray = withContext(Dispatchers.Default) {
        ByteArrayOutputStream().use { out ->
            signature.asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, out)
            out.toByteArray()
        }
    }
}
