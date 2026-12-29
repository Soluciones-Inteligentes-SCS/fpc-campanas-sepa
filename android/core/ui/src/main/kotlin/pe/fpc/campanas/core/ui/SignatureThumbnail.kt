package pe.fpc.campanas.core.ui

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

/** Miniatura de la firma guardada en [path]. Se lee del disco fuera del hilo principal. */
@Composable
fun SignatureThumbnail(path: String, contentDescription: String, modifier: Modifier = Modifier) {
    val bitmap by produceState<ImageBitmap?>(initialValue = null, path) {
        value = withContext(Dispatchers.IO) { BitmapFactory.decodeFile(path)?.asImageBitmap() }
    }
    val image = bitmap ?: return
    Image(
        bitmap = image,
        contentDescription = contentDescription,
        contentScale = ContentScale.Fit,
        modifier = modifier
            .height(40.dp)
            .background(CampanasTheme.colors.surface, CampanasTheme.shapes.small)
            .border(CampanasTheme.sizes.borderThin, CampanasTheme.colors.outline, CampanasTheme.shapes.small)
            .padding(horizontal = 6.dp, vertical = 2.dp),
    )
}
