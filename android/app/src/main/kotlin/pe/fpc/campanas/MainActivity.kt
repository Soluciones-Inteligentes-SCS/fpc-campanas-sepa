package pe.fpc.campanas

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.navigation.AppRoot

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            CampanasTheme {
                AppRoot()
            }
        }
    }
}
