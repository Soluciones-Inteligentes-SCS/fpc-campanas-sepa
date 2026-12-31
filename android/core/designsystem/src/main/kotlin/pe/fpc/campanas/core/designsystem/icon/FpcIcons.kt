package pe.fpc.campanas.core.designsystem.icon

/** Círculo como path (los arcos van con banderas separadas por espacios). */
private fun circle(cx: Float, cy: Float, r: Float): String =
    "M${cx - r},${cy} a$r,$r 0 1 0 ${2 * r},0 a$r,$r 0 1 0 ${-2 * r},0 z"

/** Íconos de las pantallas nuevas (propuesta en Lienzo). Trazo 24×24 redondeado. */
object FpcIcons {
    val Back by lazy { strokeIcon("Back", 2.2f, "M15 5l-7 7 7 7") }
    val Forward by lazy { strokeIcon("Forward", 2.2f, "M9 5l7 7-7 7") }
    val ArrowBack by lazy { strokeIcon("ArrowBack", 2f, "M19 12H5M11 6l-6 6 6 6") }
    val ChevronDown by lazy { strokeIcon("ChevronDown", 2.2f, "M6 9l6 6 6-6") }
    val Home by lazy { strokeIcon("Home", 1.9f, "M4 10.5L12 4l8 6.5V19a1 1 0 0 1 -1 1h-4.5v-6h-5v6H5a1 1 0 0 1 -1 -1z") }
    val Calendar by lazy { strokeIcon("Calendar", 1.9f, roundRect(3.5f, 5f, 17f, 15f, 2.5f), "M3.5 10h17M8 3v4M16 3v4") }
    val People by lazy {
        strokeIcon(
            "People2", 1.9f, circle(9f, 8.5f, 3.2f), "M3.5 19.5c0.6 -3.2 2.8 -5 5.5 -5s4.9 1.8 5.5 5",
            circle(17f, 9.5f, 2.4f), "M16 14.6c2.3 0.1 3.9 1.7 4.5 4.4",
        )
    }
    val More by lazy { strokeIcon("More", 2.6f, "M5.5 12h0.01M12 12h0.01M18.5 12h0.01") }
    val CloudOk by lazy {
        strokeIcon("CloudOk", 2f, "M7 18.5h10a4 4 0 0 0 0.6 -7.95A5.5 5.5 0 0 0 7 9.6 4.5 4.5 0 0 0 7 18.5z", "M9.5 13.8l1.8 1.8 3.4 -3.6")
    }
    val CloudUp by lazy {
        strokeIcon("CloudUp", 2f, "M7 18.5h10a4 4 0 0 0 0.6 -7.95A5.5 5.5 0 0 0 7 9.6 4.5 4.5 0 0 0 7 18.5z", "M12 16v-5M9.8 13L12 10.8l2.2 2.2")
    }
    val CloudOff by lazy {
        strokeIcon(
            "CloudOff", 2f, "M3.5 3.5l17 17",
            "M9.2 6.6A5.5 5.5 0 0 1 17.6 10.55 4 4 0 0 1 19.6 17.4M16 18.5H7A4.5 4.5 0 0 1 6.2 9.6",
        )
    }
    val Info by lazy { strokeIcon("Info", 1.9f, circle(12f, 12f, 9f), "M12 11v5.5M12 7.5v0.01") }
    val Alert by lazy { strokeIcon("AlertTri", 2f, "M12 4L2.8 19.5h18.4z", "M12 10v4.5M12 17v0.01") }
    val Error by lazy { strokeIcon("ErrorCircle", 2f, circle(12f, 12f, 9f), "M12 7.5v5.5M12 16.5v0.01") }
    val Filter by lazy { strokeIcon("Filter", 1.6f, "M4 5.5h16l-6 7.2v5.3l-4 2v-7.3z") }
    val Logout by lazy { strokeIcon("Logout", 1.9f, "M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1 -2 2H14", "M10 16.5L5.5 12 10 7.5M5.5 12H15") }
    val Clock by lazy { strokeIcon("Clock", 1.8f, circle(12f, 12f, 8.5f), "M12 7.5V12l3 2") }
    val Lock by lazy { strokeIcon("Lock2", 1.8f, roundRect(5f, 10.5f, 14f, 9.5f, 2.5f), "M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5") }
    val Signal by lazy { strokeIcon("Signal", 2f, "M5 18v-2M10 18v-5M15 18V9M20 18V5") }
    val Check by lazy { strokeIcon("Check2", 2.6f, "M5 12.5l4.5 4.5L19 7.5") }
    val Close by lazy { strokeIcon("Close2", 2f, "M6 6l12 12M18 6L6 18") }
    val Search by lazy { strokeIcon("Search2", 1.6f, circle(11f, 11f, 6.5f), "M20 20l-4.2 -4.2") }
    val Download by lazy { strokeIcon("Download", 1.6f, "M12 4v11M7.5 10.5L12 15l4.5 -4.5", "M5 19.5h14") }
    val Upload by lazy { strokeIcon("Upload2", 1.8f, "M12 15V4.5M7.5 9L12 4.5 16.5 9", "M5 19.5h14") }
    val Id by lazy { strokeIcon("Id", 1.8f, roundRect(3f, 5f, 18f, 14f, 2.5f), circle(9f, 11f, 2f), "M6 16c0.5 -1.6 1.6 -2.4 3 -2.4s2.5 0.8 3 2.4M14.5 10h4M14.5 13.5h3") }
    val Pen by lazy { strokeIcon("Pen", 1.8f, "M4 20h4L19 9a2.8 2.8 0 0 0 -4 -4L4 16z", "M13.5 6.5l4 4") }
    val Survey by lazy { strokeIcon("Survey", 1.8f, roundRect(5f, 3.5f, 14f, 17f, 2.5f), "M9 8.5h6M9 12h6M9 15.5h4") }
    val Flask by lazy { strokeIcon("Flask", 1.8f, "M9.5 3.5h5M10.5 3.5v5.5L5.6 17.6A2 2 0 0 0 7.4 20.5h9.2a2 2 0 0 0 1.8 -2.9L13.5 9V3.5", "M7.5 14h9") }
    val Note by lazy { strokeIcon("Note", 1.8f, "M5 4.5h14v11l-4.5 4.5H5z", "M14.5 20v-4.5H19M8.5 9h7M8.5 12.5h4") }
    val Group by lazy { strokeIcon("Group", 1.8f, circle(12f, 8f, 3f), "M6.5 19c0.6 -3 2.7 -4.7 5.5 -4.7s4.9 1.7 5.5 4.7", circle(5f, 10.5f, 2f), circle(19f, 10.5f, 2f)) }
    val Chat by lazy { strokeIcon("Chat", 1.8f, "M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1 -1.5 -1.5V7A1.5 1.5 0 0 1 5 5.5z") }
    val Mic by lazy { strokeIcon("Mic2", 1.9f, roundRect(9f, 3f, 6f, 11f, 3f), "M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3") }
    val Play by lazy { strokeIcon("Play", 2f, "M8 5.5v13l10.5 -6.5z") }
    val Stop by lazy { strokeIcon("Stop", 2f, roundRect(7f, 7f, 10f, 10f, 2f)) }
    val EyeOff by lazy {
        strokeIcon(
            "EyeOff", 2f, "M3 3l18 18",
            "M10.6 5.1A9.6 9.6 0 0 1 12 5c5 0 8.5 4.5 9.5 7a13 13 0 0 1 -2.6 3.7M6.4 6.4A13.4 13.4 0 0 0 2.5 12c1 2.5 4.5 7 9.5 7a9.3 9.3 0 0 0 5.2 -1.6",
            "M9.9 9.9a3 3 0 0 0 4.2 4.2",
        )
    }
    val Ribbon by lazy {
        strokeIcon("Ribbon", 2.4f, "M12 3c-2.5 0 -4 1.8 -4 4 0 3.5 4 6.5 8.5 14M12 3c2.5 0 4 1.8 4 4 0 3.5 -4 6.5 -8.5 14")
    }
    val Heart by lazy { strokeIcon("Heart", 1.8f, "M12 20s-7.5 -4.4 -7.5 -10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6 -7.5 10 -7.5 10z") }
    val User by lazy { strokeIcon("User", 1.8f, circle(12f, 8f, 3.5f), "M5 20c0.8 -3.6 3.6 -5.5 7 -5.5s6.2 1.9 7 5.5") }
    val Shield by lazy { strokeIcon("Shield", 1.8f, "M12 3.5l7 2.5v5.5c0 4.5 -3 7.8 -7 9 -4 -1.2 -7 -4.5 -7 -9V6z") }
    val Phone by lazy { strokeIcon("Phone", 1.8f, roundRect(7f, 2.5f, 10f, 19f, 2.5f), "M11 18.5h2") }
    val Cake by lazy { strokeIcon("Cake", 1.8f, "M4.5 20.5h15M5.5 20.5v-7a1.5 1.5 0 0 1 1.5 -1.5h10a1.5 1.5 0 0 1 1.5 1.5v7", "M5.5 15.5c1.3 1 2.6 1 3.9 0s2.6 -1 3.9 0 2.6 1 3.9 0", "M12 12V8.5M12 5.5v0.01") }
}
