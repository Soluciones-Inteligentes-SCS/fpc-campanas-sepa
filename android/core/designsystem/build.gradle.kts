plugins {
    alias(libs.plugins.campanas.android.library)
    alias(libs.plugins.campanas.android.compose)
}

android {
    namespace = "pe.fpc.campanas.core.designsystem"
    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            all {
                // Graba las capturas del catálogo en build/outputs/roborazzi.
                it.systemProperty("roborazzi.test.record", "true")
            }
        }
    }
}

dependencies {
    // El tema se expone a quien dependa del design system.
    api(platform(libs.androidx.compose.bom))
    api(libs.androidx.compose.material3)
    // Los componentes reciben colecciones inmutables (estables para Compose).
    api(libs.kotlinx.collections.immutable)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
