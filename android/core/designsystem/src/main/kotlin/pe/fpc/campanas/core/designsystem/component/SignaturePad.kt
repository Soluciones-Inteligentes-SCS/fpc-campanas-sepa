package pe.fpc.campanas.core.designsystem.component

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.toSize
import pe.fpc.campanas.core.designsystem.R
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme

private val InkStroke: Dp = 2.5.dp

/**
 * Trazos de una firma. Vive mientras dura la pantalla; para guardarla se exporta con
 * [toImageBitmap] (PNG con fondo transparente lo arma la capa de datos).
 */
@Stable
class SignaturePadState {
    private val strokes = mutableStateListOf<List<Offset>>()
    private val current = mutableStateListOf<Offset>()
    internal var canvasSize by mutableStateOf(IntSize.Zero)

    val isEmpty: Boolean by derivedStateOf { strokes.isEmpty() && current.isEmpty() }

    fun clear() {
        strokes.clear()
        current.clear()
    }

    internal fun start(point: Offset) {
        current.clear()
        current.add(point)
    }

    internal fun extend(point: Offset) {
        current.add(point)
    }

    internal fun finish() {
        if (current.isNotEmpty()) strokes.add(current.toList())
        current.clear()
    }

    internal fun DrawScope.drawInk(color: Color, width: Float) {
        strokes.forEach { drawStroke(it, color, width) }
        if (current.isNotEmpty()) drawStroke(current, color, width)
    }

    /**
     * Rasteriza la firma al tamaño en pantalla, con fondo transparente. `null` si está
     * vacía o el lienzo aún no se midió.
     */
    fun toImageBitmap(density: Density, color: Color = Color.Black): ImageBitmap? {
        if (isEmpty || canvasSize == IntSize.Zero) return null
        val bitmap = ImageBitmap(canvasSize.width, canvasSize.height)
        val width = with(density) { InkStroke.toPx() }
        CanvasDrawScope().draw(
            density = density,
            layoutDirection = LayoutDirection.Ltr,
            canvas = androidx.compose.ui.graphics.Canvas(bitmap),
            size = canvasSize.toSize(),
        ) { drawInk(color, width) }
        return bitmap
    }
}

@Composable
fun rememberSignaturePadState(): SignaturePadState = remember { SignaturePadState() }

/**
 * Recuadro de firma con línea base, ✕, nombre del firmante y placeholder. Consume los
 * gestos para que la pantalla no se desplace mientras se firma.
 */
@Composable
fun SignaturePad(
    state: SignaturePadState,
    modifier: Modifier = Modifier,
    signerName: String? = null,
    error: Boolean = false,
    enabled: Boolean = true,
) {
    val c = CampanasTheme.colors
    val shape = CampanasTheme.shapes.item
    val area = stringResource(R.string.ds_signature_area)
    val stateText = stringResource(if (state.isEmpty) R.string.ds_signature_empty else R.string.ds_signature_done)

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(150.dp)
            .background(c.surface, shape)
            .border(CampanasTheme.sizes.borderThick, if (error) c.danger else c.outlineStrong, shape)
            .semantics {
                contentDescription = area
                stateDescription = stateText
            },
    ) {
        // Guía: línea base y ✕.
        Box(
            Modifier
                .align(Alignment.BottomStart)
                .padding(start = 16.dp, end = 16.dp, bottom = 34.dp)
                .fillMaxWidth()
                .height(CampanasTheme.sizes.borderThick)
                .background(c.outline),
        )
        Text(
            text = "✕",
            color = c.textTertiary,
            fontSize = 16.sp,
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(start = 16.dp, bottom = 36.dp),
        )
        if (signerName != null) {
            Text(
                text = signerName,
                style = CampanasTheme.typography.caption.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Normal),
                color = c.textSecondary,
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 16.dp, bottom = 10.dp),
            )
        }
        if (state.isEmpty) {
            Text(
                text = stringResource(R.string.ds_signature_placeholder),
                style = CampanasTheme.typography.bodyMedium,
                color = c.textTertiary,
                modifier = Modifier.align(Alignment.Center),
            )
        }
        val ink = c.text
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .onSizeChanged { state.canvasSize = it }
                .then(if (enabled) Modifier.signatureInput(state) else Modifier),
        ) {
            with(state) { drawInk(ink, InkStroke.toPx()) }
        }
    }
}

private fun Modifier.signatureInput(state: SignaturePadState) = pointerInput(state) {
    awaitEachGesture {
        val bounds = Size(size.width.toFloat(), size.height.toFloat())
        fun Offset.clamp() = Offset(x.coerceIn(0f, bounds.width), y.coerceIn(0f, bounds.height))
        val down = awaitFirstDown()
        down.consume()
        state.start(down.position.clamp())
        while (true) {
            val event = awaitPointerEvent()
            val change = event.changes.firstOrNull { it.id == down.id } ?: break
            change.historical.forEach { state.extend(it.position.clamp()) }
            state.extend(change.position.clamp())
            change.consume()
            if (!change.pressed) break
        }
        state.finish()
    }
}

private fun DrawScope.drawStroke(points: List<Offset>, color: Color, width: Float) {
    if (points.size == 1) {
        drawCircle(color = color, radius = width / 2, center = points.first())
        return
    }
    // Curvas cuadráticas entre puntos medios: trazo suave sin costo extra.
    val path = Path().apply {
        moveTo(points[0].x, points[0].y)
        for (i in 1 until points.size) {
            val prev = points[i - 1]
            val cur = points[i]
            quadraticTo(prev.x, prev.y, (prev.x + cur.x) / 2, (prev.y + cur.y) / 2)
        }
        lineTo(points.last().x, points.last().y)
    }
    drawPath(path, color, style = Stroke(width = width, cap = StrokeCap.Round, join = StrokeJoin.Round))
}

@Preview(showBackground = true, widthDp = 360)
@Composable
internal fun SignaturePadPreview() {
    CampanasTheme {
        Box(Modifier.padding(18.dp)) {
            SignaturePad(state = rememberSignaturePadState(), signerName = "María Quispe Huamán")
        }
    }
}
