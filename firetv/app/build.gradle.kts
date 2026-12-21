plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Board address baked into the APK. Change it at build time with
// `gradle assembleRelease -PboardUrl=http://...`, or on the TV from the
// in-app settings (Menu button on the remote).
val boardUrl: String = (project.findProperty("boardUrl") as String?)
    ?: System.getenv("BOARD_URL")
    ?: "http://192.168.1.240:3001"

// Release signing comes from environment variables (GitHub secrets in CI).
// Without them the release APK is signed with the debug key, which still
// installs, but each new CI runner has a different debug key, so updating
// needs an uninstall first. See firetv/README.md, "Signing key".
val keystorePath: String? = System.getenv("ANDROID_KEYSTORE_PATH")

android {
    namespace = "com.siliconbay.familyboard"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.siliconbay.familyboard"
        minSdk = 25 // Fire OS 6 and later; the Cube runs Fire OS 7 or 8
        targetSdk = 34
        versionCode = (System.getenv("VERSION_CODE") ?: "1").toInt()
        versionName = System.getenv("VERSION_NAME") ?: "0.1.0"
        buildConfigField("String", "BOARD_URL", "\"$boardUrl\"")
    }

    signingConfigs {
        if (keystorePath != null) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("ANDROID_KEY_ALIAS")
                keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (keystorePath != null) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}
