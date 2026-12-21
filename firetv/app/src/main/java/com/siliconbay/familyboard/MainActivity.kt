package com.siliconbay.familyboard

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebView
import android.widget.CheckBox
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import java.util.Calendar

/**
 * The board, full screen. Menu on the remote opens settings (board address,
 * keep awake, screensaver mode). The address can also be set over adb:
 *   adb shell am start -n com.siliconbay.familyboard/.MainActivity --es board_url http://192.168.1.240:3001
 */
class MainActivity : Activity(), BoardWebView.Listener {

    private lateinit var prefs: Prefs
    private lateinit var root: FrameLayout
    private lateinit var offline: TextView
    private var webView: WebView? = null
    private val handler = Handler(Looper.getMainLooper())

    private var retrySeconds = 0
    private val retryTick = object : Runnable {
        override fun run() {
            if (retrySeconds <= 0) {
                loadBoard()
                return
            }
            showOffline()
            retrySeconds--
            handler.postDelayed(this, 1000)
        }
    }
    private val nightlyReload = Runnable {
        // A WebView left open for weeks slowly leaks memory; start fresh each night.
        loadBoard()
        scheduleNightlyReload()
    }
    private var lastError = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        applyUrlExtra(intent)

        root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        offline = TextView(this).apply {
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
            gravity = Gravity.CENTER
            setPadding(96, 96, 96, 96)
            visibility = View.GONE
        }
        setContentView(root)
        buildWebView()
        root.addView(offline, FrameLayout.LayoutParams(-1, -1))
        hideSystemUi()
        applyKeepAwake()
        loadBoard()
        scheduleNightlyReload()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (applyUrlExtra(intent)) loadBoard()
    }

    private fun applyUrlExtra(intent: Intent?): Boolean {
        val url = intent?.getStringExtra(EXTRA_BOARD_URL)?.takeIf { it.isNotBlank() } ?: return false
        prefs.boardUrl = url
        return true
    }

    private fun buildWebView() {
        webView?.let { root.removeView(it); it.destroy() }
        val view = BoardWebView.create(this, this)
        root.addView(view, 0, FrameLayout.LayoutParams(-1, -1))
        view.requestFocus()
        webView = view
    }

    private fun loadBoard() {
        handler.removeCallbacks(retryTick)
        offline.visibility = View.GONE
        webView?.loadUrl(prefs.boardUrl)
    }

    override fun onPageLoaded(url: String) {
        offline.visibility = View.GONE
        webView?.requestFocus()
    }

    override fun onLoadFailed(description: String) {
        lastError = description
        retrySeconds = RETRY_SECONDS
        handler.removeCallbacks(retryTick)
        handler.post(retryTick)
    }

    override fun onRendererGone() {
        buildWebView()
        loadBoard()
    }

    private fun showOffline() {
        offline.text = getString(R.string.offline_message, prefs.boardUrl, retrySeconds) +
            if (lastError.isNotEmpty()) "\n\n($lastError)" else ""
        offline.setBackgroundColor(Color.BLACK)
        offline.visibility = View.VISIBLE
    }

    private fun scheduleNightlyReload() {
        handler.removeCallbacks(nightlyReload)
        val next = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 3)
            set(Calendar.MINUTE, 30)
            set(Calendar.SECOND, 0)
            if (timeInMillis <= System.currentTimeMillis()) add(Calendar.DAY_OF_YEAR, 1)
        }
        handler.postDelayed(nightlyReload, next.timeInMillis - System.currentTimeMillis())
    }

    private fun applyKeepAwake() {
        if (prefs.keepAwake) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    @Suppress("DEPRECATION")
    private fun hideSystemUi() {
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN
            or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemUi()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        if (keyCode == KeyEvent.KEYCODE_MENU || keyCode == KeyEvent.KEYCODE_SETTINGS) {
            showSettings()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        val view = webView
        if (view != null && view.canGoBack()) {
            view.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    private fun showSettings() {
        val pad = (24 * resources.displayMetrics.density).toInt()
        val urlField = EditText(this).apply {
            setText(prefs.boardUrl)
            setSingleLine()
            setSelection(text.length)
        }
        val keepAwake = CheckBox(this).apply {
            text = getString(R.string.settings_keep_awake)
            isChecked = prefs.keepAwake
        }
        val dreamPhotos = CheckBox(this).apply {
            text = getString(R.string.settings_dream_photos)
            isChecked = prefs.dreamShowsPhotos
        }
        val label = TextView(this).apply { text = getString(R.string.settings_url_label) }
        val version = TextView(this).apply {
            text = "Version ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})"
            alpha = 0.6f
        }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad / 2, pad, 0)
            addView(label)
            addView(urlField)
            addView(keepAwake)
            addView(dreamPhotos)
            addView(version)
        }
        AlertDialog.Builder(this)
            .setTitle(R.string.settings_title)
            .setView(layout)
            .setPositiveButton(R.string.settings_save) { _, _ ->
                prefs.boardUrl = urlField.text.toString()
                prefs.keepAwake = keepAwake.isChecked
                prefs.dreamShowsPhotos = dreamPhotos.isChecked
                applyKeepAwake()
                loadBoard()
            }
            .setNeutralButton(R.string.settings_reset) { _, _ ->
                prefs.resetUrl()
                loadBoard()
            }
            .setNegativeButton(R.string.settings_cancel, null)
            .show()
    }

    override fun onResume() {
        super.onResume()
        webView?.onResume()
    }

    override fun onPause() {
        webView?.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        webView?.destroy()
        webView = null
        super.onDestroy()
    }

    companion object {
        const val EXTRA_BOARD_URL = "board_url"
        private const val RETRY_SECONDS = 15
    }
}
