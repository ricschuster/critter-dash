package app.critterdash.game;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    SplashScreen.installSplashScreen(this);
    super.onCreate(savedInstanceState);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    drawIntoCutout();
    hideSystemBars();
    keepTextSize();
    // Capacitor without its App plugin leaves back to the activity, which
    // would close it. The dispatcher also serves Android 13+ predictive back.
    getOnBackPressedDispatcher()
        .addCallback(
            this,
            new OnBackPressedCallback(true) {
              @Override
              public void handleOnBackPressed() {
                goBack();
              }
            });
  }

  @Override
  public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) hideSystemBars();
  }

  /** One screen back, as the game says; on the first screen, to the background. */
  private void goBack() {
    WebView web = getBridge() == null ? null : getBridge().getWebView();
    if (web == null) {
      moveTaskToBack(true);
      return;
    }
    web.evaluateJavascript(
        "!!(window.critterDashBack && window.critterDashBack())",
        handled -> {
          if (!"true".equals(handled)) moveTaskToBack(true);
        });
  }

  /**
   * As games do, the system's font size is not applied: the screens are drawn
   * to fit, and larger text ran over its neighbours and off a small phone.
   */
  private void keepTextSize() {
    WebView web = getBridge() == null ? null : getBridge().getWebView();
    if (web != null) web.getSettings().setTextZoom(100);
  }

  private void drawIntoCutout() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return;
    WindowManager.LayoutParams params = getWindow().getAttributes();
    params.layoutInDisplayCutoutMode =
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
            ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    getWindow().setAttributes(params);
  }

  /** Full screen: a swipe from the edge shows the bars for a moment. */
  private void hideSystemBars() {
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    WindowInsetsControllerCompat controller =
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    controller.setSystemBarsBehavior(
        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    controller.hide(WindowInsetsCompat.Type.systemBars());
  }
}
