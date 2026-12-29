package fr.xivstatisfy;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/** Une fenêtre qui affiche l'appli, servie par le petit serveur intégré. */
public class MainActivity extends Activity {
  private static final int CHOISIR = 1, ENREGISTRER = 2;
  private WebView web;
  private TextView attente;
  private ValueCallback<Uri[]> choix;
  private String aEcrire;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    boolean fr = Locale.getDefault().getLanguage().equals("fr");
    FrameLayout page = new FrameLayout(this);
    page.setBackgroundColor(Color.parseColor("#0f1420"));
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#0f1420"));
    web.setVisibility(View.INVISIBLE);
    attente = new TextView(this);
    attente.setText(fr ? "XIVStatisfy démarre…" : "Starting XIVStatisfy…");
    attente.setTextColor(Color.parseColor("#d9b25f"));
    attente.setTextSize(18);
    attente.setGravity(Gravity.CENTER);
    attente.setPadding(48, 48, 48, 48);
    page.addView(web);
    page.addView(attente);
    setContentView(page);

    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setUserAgentString(s.getUserAgentString() + " XIVStatisfyAndroid");
    WebView.setWebContentsDebuggingEnabled(BuildConfig.ESSAI);
    web.addJavascriptInterface(new Pont(), "AppliAndroid");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (!r.isForMainFrame() || r.getUrl().toString().startsWith(Serveur.ADRESSE)) return false;
        String type = r.getUrl().getScheme(); // les autres sites s'ouvrent dans le navigateur du téléphone
        if ("https".equals(type) || "http".equals(type) || "mailto".equals(type)) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* pas de navigateur */ }
        return true;
      }
      @Override public void onPageFinished(WebView v, String u) { web.setVisibility(View.VISIBLE); attente.setVisibility(View.GONE); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> r, FileChooserParams p) {
        if (choix != null) choix.onReceiveValue(null);
        choix = r;
        // Les fichiers .json n'ont pas de type reconnu par tous les téléphones : on montre tout
        Intent i = p.createIntent();
        String t = i.getType();
        if (t == null || !t.startsWith("image/")) i.setType("*/*").removeExtra(Intent.EXTRA_MIME_TYPES);
        try { startActivityForResult(i, CHOISIR); return true; } catch (ActivityNotFoundException e) { choix = null; return false; }
      }
    });

    new Thread(() -> {
      String err = null;
      try {
        Serveur.lancer(getApplicationContext());
        long fin = System.currentTimeMillis() + 40000;
        while (!Serveur.pret()) { if (System.currentTimeMillis() > fin) throw new Exception("délai dépassé"); Thread.sleep(150); }
      } catch (Throwable e) { err = String.valueOf(e.getMessage()); android.util.Log.e("XIVStatisfy", "démarrage", e); }
      String x = err;
      runOnUiThread(() -> {
        if (isDestroyed()) return;
        if (x == null) web.loadUrl(Serveur.ADRESSE);
        else attente.setText((fr ? "L'appli n'a pas pu démarrer. Ferme-la complètement et rouvre-la.\n\n" : "The app could not start. Close it completely and open it again.\n\n") + x);
      });
    }).start();
  }

  /** Ce que la page peut demander au téléphone : enregistrer une sauvegarde, là où le joueur le choisit. */
  private final class Pont {
    @JavascriptInterface public String version() {
      try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void enregistrer(String nom, String texte) {
      runOnUiThread(() -> {
        aEcrire = texte;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, nom);
        try { startActivityForResult(i, ENREGISTRER); } catch (ActivityNotFoundException e) { aEcrire = null; }
      });
    }
  }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    if (q == CHOISIR && choix != null) { choix.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r, d)); choix = null; }
    if (q == ENREGISTRER) {
      if (r == RESULT_OK && d != null && d.getData() != null && aEcrire != null)
        try (OutputStream o = getContentResolver().openOutputStream(d.getData())) { o.write(aEcrire.getBytes(StandardCharsets.UTF_8)); } catch (Exception e) { android.util.Log.e("XIVStatisfy", "sauvegarde", e); }
      aEcrire = null;
    }
  }

  /** Le bouton retour du téléphone fait la même chose que celui de l'appli. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("typeof phoneBack === 'function' && phoneBack()", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
  }
}
