plugins {
    alias(libs.plugins.campanas.android.library)
    alias(libs.plugins.campanas.android.compose)
}

android {
    namespace = "pe.fpc.campanas.core.ui"
}

dependencies {
    api(projects.core.common)
    implementation(projects.core.designsystem)
    implementation(libs.androidx.lifecycle.runtime.compose)
}
