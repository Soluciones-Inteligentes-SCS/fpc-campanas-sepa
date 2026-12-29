plugins {
    alias(libs.plugins.campanas.android.library)
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "pe.fpc.campanas.core.navigation"
}

dependencies {
    api(libs.androidx.navigation3.runtime)
    implementation(libs.kotlinx.serialization.core)
}
