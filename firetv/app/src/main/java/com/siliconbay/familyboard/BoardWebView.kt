package com.siliconbay.familyboard

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.view.View
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

/**
 * One place that sets up a WebView for the board, shared by the app and the
 * screensaver so both behave the same and share the same login (cookies and
 * local storage live in the app's data folder, so pairing the board once in
 * the app covers the screensaver too).
 */
object BoardWebView {

    interface Listener {
        fun onPageLoaded(url: String) {}
        fun onLoadFailed(description: String) {}
        /** The renderer crashed or was killed for memory; the WebView must be rebuilt. */
        fun onRendererGone() {}
    }

    @SuppressLint("SetJavaScriptEnabled")
    fun create(context: Context, listener: Listener): WebView {
        val webView = WebView(context)
        webView.setBackgroundColor(Color.BLACK)
        webView.isFocusable = true
        webView.isFocusableInTouchMode = true
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            @Suppress("DEPRECATION")
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            loadWithOverviewMode = true
            useWideViewPort = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            userAgentString = "$userAgentString FamilyBoardTV/${BuildConfig.VERSION_NAME}"
        }

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            private var failed = false

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                failed = false
            }

            override fun onPageFinished(view: WebView, url: String) {
                CookieManager.getInstance().flush()
                if (!failed) listener.onPageLoaded(url)
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    failed = true
                    listener.onLoadFailed(error.description?.toString() ?: "error ${error.errorCode}")
                }
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                listener.onRendererGone()
                return true
            }
        }
        return webView
    }

    /** Shows the board's own photo screensaver now (webapp: lib/screensaver-gate.ts). */
    const val SHOW_PHOTO_SCREENSAVER_JS =
        "window.dispatchEvent(new CustomEvent('tiedenwerk:preview-screensaver'));"
}
