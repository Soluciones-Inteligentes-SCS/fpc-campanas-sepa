package pe.fpc.campanas.core.designsystem.icon

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/**
 * Íconos de trazo de la demo (24×24, trazo redondeado). Se tiñen con `Icon(tint = …)`.
 * Se agregan aquí a medida que las pantallas los necesiten.
 */
object CampanasIcons {
    val ChevronRight by lazy { strokeIcon("ChevronRight", 2.4f, "M9 6l6 6-6 6") }
    val ChevronLeft by lazy { strokeIcon("ChevronLeft", 2.4f, "M15 6l-6 6 6 6") }
    val Check by lazy { strokeIcon("Check", 2.6f, "M5 12.5l4.5 4.5L19 7.5") }
    val Close by lazy { strokeIcon("Close", 2f, "M6 6l12 12M18 6L6 18") }
    val Plus by lazy { strokeIcon("Plus", 2f, "M12 5v14M5 12h14") }
    val Mail by lazy {
        strokeIcon("Mail", 2f, roundRect(3f, 5f, 18f, 14f, 2.5f), "M3.5 6.5l8.5 6.5 8.5-6.5")
    }
    val Mic by lazy {
        strokeIcon("Mic", 2f, roundRect(9f, 2.5f, 6f, 12f, 3f), "M5 11.5 a7 7 0 0 0 14 0 M12 18.5 v3")
    }

    /** Celular en la mano: "entregue el celular al beneficiario". */
    val Handover by lazy {
        strokeIcon("Handover", 2f, roundRect(7f, 2.5f, 10f, 19f, 2.5f), "M11 18.5h2")
    }

    /** Destino "Campañas" de la barra inferior. */
    val Campaigns by lazy {
        strokeIcon("Campaigns", 2f, roundRect(4f, 3.5f, 16f, 17f, 2.5f), "M8 9h8M8 13h8M8 17h5")
    }

    /** Dato editable (filas del resumen de etapa). */
    val Pencil by lazy { strokeIcon("Pencil", 2f, "M12 20h9", "M16.5 3.5 a2.12 2.12 0 0 1 3 3 L7 19 l-4 1 l1 -4 z") }

    /** Borrar un dígito del teclado numérico. */
    val Backspace by lazy { strokeIcon("Backspace", 2f, "M21 5H9l-6 7 6 7h12z", "M17 9l-6 6M11 9l6 6") }

    /** Aviso: falta un dato. */
    val Alert by lazy { strokeIcon("Alert", 2f, "M12 8v5M12 16.5v0.01", roundRect(3f, 3f, 18f, 18f, 9f)) }

    /** Destino "Registros" de la barra inferior. */
    val Records by lazy { strokeIcon("Records", 2f, "M12 3v12M7 10l5 5 5-5M4 20h16") }

    /** Pestaña Hoy. */
    val Today by lazy { strokeIcon("Today", 2f, roundRect(3f, 4.5f, 18f, 16.5f, 2.5f), "M3 9.5h18M8 2.5v4M16 2.5v4M8.5 14.5l2.5 2.5 4.5-4.5") }

    /** Pestaña Participantes. */
    val People by lazy {
        strokeIcon(
            "People",
            2f,
            "M16 21v-2a4 4 0 0 0 -4 -4H6a4 4 0 0 0 -4 4v2",
            "M9 11 a4 4 0 1 0 0 -8 a4 4 0 1 0 0 8 z",
            "M22 21v-2a4 4 0 0 0 -3 -3.9M16 3.1a4 4 0 0 1 0 7.8",
        )
    }

    /** Pestaña Seguimiento. */
    val FollowUp by lazy { strokeIcon("FollowUp", 2f, "M3 12h4l3 -8 4 16 3 -8h4") }

    val Search by lazy { strokeIcon("Search", 2f, "M11 18 a7 7 0 1 0 0 -14 a7 7 0 1 0 0 14 z", "M20 20l-4 -4") }

    val Lock by lazy { strokeIcon("Lock", 2f, roundRect(4f, 11f, 16f, 10f, 2f), "M8 11V7a4 4 0 0 1 8 0v4") }

    val Upload by lazy { strokeIcon("Upload", 2f, "M12 15V3M7 8l5 -5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-4") }

    val Account by lazy {
        strokeIcon("Account", 2f, "M12 12 a4 4 0 1 0 0 -8 a4 4 0 1 0 0 8 z", "M4 21a8 8 0 0 1 16 0")
    }

    /** Destino "Contactar" de la barra inferior. */
    val Call by lazy {
        strokeIcon(
            "Call",
            2f,
            "M22 16.9 v2.2 a2 2 0 0 1 -2.2 2 a19.8 19.8 0 0 1 -8.6 -3.1 a19.5 19.5 0 0 1 -6 -6 " +
                "A19.8 19.8 0 0 1 2.1 4.2 A2 2 0 0 1 4.1 2 h2.2 a2 2 0 0 1 2 1.7 c0.1 0.9 0.3 1.7 0.6 2.5 " +
                "a2 2 0 0 1 -0.5 2.1 L7.1 9.6 a16 16 0 0 0 6 6 l1.3 -1.3 a2 2 0 0 1 2.1 -0.5 " +
                "c0.8 0.3 1.6 0.5 2.5 0.6 a2 2 0 0 1 1.7 2 z",
        )
    }
}

internal fun strokeIcon(name: String, strokeWidth: Float, vararg paths: String): ImageVector =
    ImageVector.Builder(
        name = name,
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f,
    ).apply {
        paths.forEach { d ->
            addPath(
                pathData = addPathNodes(d),
                stroke = SolidColor(Color.Black),
                strokeLineWidth = strokeWidth,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
            )
        }
    }.build()

// Equivalente a <rect x y width height rx> de SVG. Los paths usan banderas de arco
// separadas por espacios: el parser de Compose no acepta la forma compacta ("0014").
internal fun roundRect(x: Float, y: Float, w: Float, h: Float, r: Float): String {
    val iw = w - 2 * r
    val ih = h - 2 * r
    return "M${x + r},${y}h${iw}a$r,$r 0 0 1 $r,${r}v${ih}a$r,$r 0 0 1 -$r,${r}" +
        "h-${iw}a$r,$r 0 0 1 -$r,-${r}v-${ih}a$r,$r 0 0 1 $r,-${r}z"
}
