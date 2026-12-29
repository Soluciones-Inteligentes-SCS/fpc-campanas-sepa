plugins {
    alias(libs.plugins.campanas.android.library)
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "pe.fpc.campanas.core.data"
    buildFeatures {
        buildConfig = true
    }
    buildTypes {
        debug {
            val demo = providers.gradleProperty("campanasDemo").orNull == "true"
            buildConfigField("boolean", "USE_MOCK_BACKEND", demo.toString())
        }
    }
    defaultConfig {
        // false: backend real (core:network). true: mocks en memoria (RF-60), sin servidor.
        buildConfigField("boolean", "USE_MOCK_BACKEND", "false")
    }
}

dependencies {
    implementation(libs.androidx.work.runtime)
    api(projects.core.common)
    api(projects.core.model)
    implementation(projects.core.database)
    implementation(projects.core.network)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.serialization.json)
    implementation(platform(libs.koin.bom))
    implementation(libs.koin.android)

    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.ktor.client.mock)
}
