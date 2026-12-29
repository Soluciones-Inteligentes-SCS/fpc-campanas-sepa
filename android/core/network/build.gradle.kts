plugins {
    alias(libs.plugins.campanas.android.library)
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "pe.fpc.campanas.core.network"
    buildFeatures {
        buildConfig = true
    }
    defaultConfig {
        // Backend de demo en Dokploy (fpc-campanas-sepa). Las rutas móviles cuelgan de /api/mobile.
        buildConfigField("String", "API_BASE_URL", "\"https://fpc-sepa-178-156-230-233.sslip.io\"")
    }
}

dependencies {
    api(projects.core.common)
    api(libs.ktor.client.core)
    implementation(libs.ktor.client.android)
    implementation(libs.ktor.client.content.negotiation)
    implementation(libs.ktor.client.logging)
    implementation(libs.ktor.serialization.kotlinx.json)
    implementation(libs.kotlinx.serialization.json)

    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.ktor.client.mock)
}
