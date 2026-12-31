plugins {
    alias(libs.plugins.campanas.android.application)
    alias(libs.plugins.campanas.android.compose)
}

android {
    namespace = "pe.fpc.campanas"
    defaultConfig {
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        applicationId = "pe.fpc.campanas"
        manifestPlaceholders["appLabel"] = "@string/app_name"
        versionCode = 1
        versionName = "0.1.0"
    }
    buildTypes {
        debug {
            if (providers.gradleProperty("campanasDemo").orNull == "true") {
                applicationIdSuffix = ".demo"
                manifestPlaceholders["appLabel"] = "Campañas"
            } else if (providers.gradleProperty("campanasLiveTest").orNull == "true") {
                applicationIdSuffix = ".livecheck"
                manifestPlaceholders["appLabel"] = "Campañas Dokploy"
            }
        }
        release {
            isMinifyEnabled = false
        }
    }
}

dependencies {
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.espresso)
    androidTestImplementation(libs.androidx.test.ext.junit)
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    implementation(projects.core.designsystem)
    implementation(projects.core.ui)
    implementation(projects.core.navigation)
    implementation(projects.core.data)
    implementation(projects.core.database)
    implementation(projects.feature.auth)
    implementation(projects.feature.campaigns)
    implementation(projects.feature.registration)
    implementation(projects.feature.records)
    implementation(projects.feature.contact)

    implementation(libs.androidx.navigation3.ui)
    implementation(libs.androidx.lifecycle.viewmodel.navigation3)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.koin.compose.viewmodel)

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.koin.bom))
    implementation(libs.koin.android)
}
