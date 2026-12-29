import org.gradle.api.Plugin
import org.gradle.api.Project
import org.gradle.kotlin.dsl.dependencies

// Módulo de feature: librería Android + Compose + Koin + design system.
class AndroidFeatureConventionPlugin : Plugin<Project> {
    override fun apply(target: Project) = with(target) {
        pluginManager.apply("campanas.android.library")
        pluginManager.apply("campanas.android.compose")
        dependencies {
            add("implementation", project(":core:designsystem"))
            add("implementation", platform(libs.library("koin-bom")))
            add("implementation", libs.library("koin-android"))
            add("implementation", libs.library("koin-compose-viewmodel"))
            add("implementation", libs.library("androidx-lifecycle-runtime-compose"))
            add("implementation", libs.library("androidx-lifecycle-viewmodel-compose"))
            add("implementation", libs.library("kotlinx-coroutines-android"))
        }
    }
}
