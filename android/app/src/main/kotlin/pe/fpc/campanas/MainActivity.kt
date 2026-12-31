package pe.fpc.campanas

import android.graphics.Color
import android.os.Bundle
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.FpcMotion
import pe.fpc.campanas.core.designsystem.theme.FpcMotion.EaseAndroid
import pe.fpc.campanas.navigation.AppRoot

class MainActivity : ComponentActivity() {

    /**
     * La primera pantalla ya tiene sus datos (lo último guardado en el teléfono). Hasta entonces
     * se queda la pantalla de inicio del sistema: así no se ve la app vacía y luego el salto
     * cuando llegan los datos, como hacen las apps grandes.
     */
    @Volatile private var firstContentReady = false

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        val start = SystemClock.uptimeMillis()
        // Tope: si algo tarda, mejor mostrar la app que dejar el logo para siempre.
        splash.setKeepOnScreenCondition {
            !firstContentReady && SystemClock.uptimeMillis() - start < MAX_SPLASH_MS
        }
        splash.setOnExitAnimationListener { provider ->
            provider.view.animate()
                .alpha(0f)
                .setDuration(FpcMotion.PAGE.toLong())
                .setInterpolator(EaseAndroid)
                .withEndAction { provider.remove() }
                .start()
        }
        // La app es siempre clara: íconos oscuros en las barras del sistema.
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
        )
        setContent {
            CampanasTheme {
                AppRoot(onFirstContent = { firstContentReady = true })
            }
        }
    }

    private companion object {
        const val MAX_SPLASH_MS = 1_500L
    }
}
