plugins {
    id("com.android.application") version "8.10.1"
    id("org.jetbrains.kotlin.android") version "2.1.20"
    id("com.google.gms.google-services") version "4.4.2" apply false
}
if (file("google-services.json").exists()) apply(plugin="com.google.gms.google-services")
android {
    namespace = "care.dawa.saathi"
    compileSdk = 36
    defaultConfig {
        applicationId = "care.dawa.saathi"
        minSdk = 27
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.firebase:firebase-messaging:24.1.1")
}
