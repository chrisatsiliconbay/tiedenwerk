package com.siliconbay.familyboard

import android.content.Context

/** Settings kept on the TV. The app and the screensaver read the same ones. */
class Prefs(context: Context) {
    private val prefs = context.getSharedPreferences("familyboard", Context.MODE_PRIVATE)

    var boardUrl: String
        get() = prefs.getString(KEY_URL, null)?.takeIf { it.isNotBlank() } ?: BuildConfig.BOARD_URL
        set(value) = prefs.edit().putString(KEY_URL, normalizeUrl(value)).apply()

    var keepAwake: Boolean
        get() = prefs.getBoolean(KEY_KEEP_AWAKE, true)
        set(value) = prefs.edit().putBoolean(KEY_KEEP_AWAKE, value).apply()

    /** true: the screensaver opens the board's own photo screensaver. false: the plain board. */
    var dreamShowsPhotos: Boolean
        get() = prefs.getBoolean(KEY_DREAM_PHOTOS, true)
        set(value) = prefs.edit().putBoolean(KEY_DREAM_PHOTOS, value).apply()

    fun resetUrl() = prefs.edit().remove(KEY_URL).apply()

    companion object {
        private const val KEY_URL = "board_url"
        private const val KEY_KEEP_AWAKE = "keep_awake"
        private const val KEY_DREAM_PHOTOS = "dream_photos"

        /** Adds http:// when someone types just "192.168.1.240:3001". */
        fun normalizeUrl(raw: String): String {
            val url = raw.trim()
            if (url.isEmpty()) return url
            return if (url.startsWith("http://") || url.startsWith("https://")) url else "http://$url"
        }
    }
}
