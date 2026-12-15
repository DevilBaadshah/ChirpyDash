package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color as AndroidColor
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.ui.theme.MyApplicationTheme

private const val PREFS_NAME = "chirpy_dash_storage"
private const val ENTRY_URL = "file:///android_asset/game/index.html"

class AndroidStorageBridge(context: Context) {
  private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  @JavascriptInterface
  fun load(key: String): String? {
    return prefs.getString(key, null)
  }

  @JavascriptInterface
  fun save(key: String, value: String) {
    prefs.edit().putString(key, value).apply()
  }
}

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    configureImmersiveMode()

    setContent {
      MyApplicationTheme {
        ChirpyDashHost(onExitApp = { finish() })
      }
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      configureImmersiveMode()
    }
  }

  private fun configureImmersiveMode() {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    controller.hide(WindowInsetsCompat.Type.systemBars())
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun ChirpyDashHost(onExitApp: () -> Unit) {
  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  val lifecycleOwner = LocalLifecycleOwner.current
  val gameDescription = stringResource(id = R.string.game_webview_description)

  DisposableEffect(lifecycleOwner, webViewRef) {
    val observer = LifecycleEventObserver { _, event ->
      val wv = webViewRef ?: return@LifecycleEventObserver
      when (event) {
        Lifecycle.Event.ON_PAUSE -> {
          wv.evaluateJavascript("window.ChirpyGame && window.ChirpyGame.onAppPause && window.ChirpyGame.onAppPause();", null)
          wv.onPause()
        }
        Lifecycle.Event.ON_RESUME -> {
          wv.onResume()
          wv.evaluateJavascript("window.ChirpyGame && window.ChirpyGame.onAppResume && window.ChirpyGame.onAppResume();", null)
        }
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
      lifecycleOwner.lifecycle.removeObserver(observer)
    }
  }

  BackHandler {
    val wv = webViewRef
    if (wv == null) {
      onExitApp()
      return@BackHandler
    }
    wv.evaluateJavascript("(window.ChirpyGame && window.ChirpyGame.handleBackPress) ? window.ChirpyGame.handleBackPress() : false;") { result ->
      if (result != "true") {
        onExitApp()
      }
    }
  }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0xFF0E0A26))
      .windowInsetsPadding(WindowInsets(0, 0, 0, 0))
      .testTag("game_webview_container")
      .semantics { contentDescription = gameDescription }
  ) {
    AndroidView(
      modifier = Modifier.fillMaxSize(),
      factory = { context ->
        WebView(context).apply {
          setBackgroundColor(AndroidColor.parseColor("#0E0A26"))
          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          isHorizontalScrollBarEnabled = false
          isVerticalScrollBarEnabled = false
          overScrollMode = View.OVER_SCROLL_NEVER

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            setSupportZoom(false)
            cacheMode = WebSettings.LOAD_DEFAULT
          }

          addJavascriptInterface(AndroidStorageBridge(context), "AndroidStorage")
          webChromeClient = WebChromeClient()
          webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
              val url = request?.url?.toString() ?: return true
              // Keep navigation strictly within bundled local game assets
              return !url.startsWith("file:///android_asset/")
            }
          }

          loadUrl(ENTRY_URL)
          webViewRef = this
        }
      },
      onRelease = { webView ->
        webViewRef = null
        webView.destroy()
      }
    )
  }
}
