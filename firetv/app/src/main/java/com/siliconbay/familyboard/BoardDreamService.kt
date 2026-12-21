package com.siliconbay.familyboard

import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.service.dreams.DreamService
import android.webkit.WebView
import android.widget.FrameLayout
import kotlin.random.Random

/**
 * The board as the Fire TV screensaver. Fire OS starts it after the idle
 * time set in Settings; any button on the remote ends it.
 *
 * By default it opens the board and then asks the board for its own photo
 * screensaver (clock, photos, next events). With that turned off in the app's
 * settings it shows the board itself. Either way the picture is nudged a few
 * pixels every few minutes so nothing sits in one place long enough to burn in.
 */
class BoardDreamService : DreamService(), BoardWebView.Listener {

    private lateinit var prefs: Prefs
    private lateinit var root: FrameLayout
    private var webView: WebView? = null
    private val handler = Handler(Looper.getMainLooper())

    private val retry = Runnable { webView?.loadUrl(prefs.boardUrl) }
    private val nudge = object : Runnable {
        override fun run() {
            webView?.animate()
                ?.translationX(Random.nextInt(-NUDGE_PX, NUDGE_PX + 1).toFloat())
                ?.translationY(Random.nextInt(-NUDGE_PX, NUDGE_PX + 1).toFloat())
                ?.setDuration(2000)
                ?.start()
            handler.postDelayed(this, NUDGE_EVERY_MS)
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        prefs = Prefs(this)
        isInteractive = false
        isFullscreen = true
        isScreenBright = true

        root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        val view = BoardWebView.create(this, this)
        // A little larger than the screen, so a nudge never shows a black edge.
        root.addView(view, FrameLayout.LayoutParams(-1, -1).apply {
            setMargins(-NUDGE_PX, -NUDGE_PX, -NUDGE_PX, -NUDGE_PX)
        })
        webView = view
        setContentView(root)
    }

    override fun onDreamingStarted() {
        super.onDreamingStarted()
        webView?.onResume()
        webView?.loadUrl(prefs.boardUrl)
        handler.postDelayed(nudge, NUDGE_EVERY_MS)
    }

    override fun onPageLoaded(url: String) {
        if (!prefs.dreamShowsPhotos) return
        // Give the board a moment to mount before asking for its screensaver.
        handler.postDelayed({
            webView?.evaluateJavascript(BoardWebView.SHOW_PHOTO_SCREENSAVER_JS, null)
        }, PHOTO_SCREENSAVER_DELAY_MS)
    }

    override fun onLoadFailed(description: String) {
        handler.removeCallbacks(retry)
        handler.postDelayed(retry, RETRY_MS)
    }

    override fun onRendererGone() {
        // Without a renderer there is nothing to show; end the screensaver.
        finish()
    }

    override fun onDreamingStopped() {
        handler.removeCallbacksAndMessages(null)
        webView?.onPause()
        super.onDreamingStopped()
    }

    override fun onDetachedFromWindow() {
        handler.removeCallbacksAndMessages(null)
        webView?.destroy()
        webView = null
        super.onDetachedFromWindow()
    }

    companion object {
        private const val NUDGE_PX = 12
        private const val NUDGE_EVERY_MS = 3 * 60 * 1000L
        private const val PHOTO_SCREENSAVER_DELAY_MS = 4000L
        private const val RETRY_MS = 30 * 1000L
    }
}
