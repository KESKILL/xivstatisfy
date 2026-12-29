package fr.xivstatisfy;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** Le serveur de l'appli (server.js), dans le téléphone et visible de ce téléphone seulement. */
final class Serveur {
  static final int PORT = 8118;
  static final String ADRESSE = "http://localhost:" + PORT + "/";
  private static boolean lance;

  static native int demarrer(String[] reglages, String[] args);

  static synchronized void lancer(Context c) throws Exception {
    if (lance) return;
    lance = true;
    File appli = new File(c.getFilesDir(), "appli"), donnees = new File(c.getFilesDir(), "donnees");
    installer(c, appli);
    donnees.mkdirs();
    // Donnés par le code natif : quand Android fait tourner l'appli sur un autre processeur, ceux posés d'ici n'arrivent pas au serveur
    String[] reglages = { "PORT=" + PORT, "HOST=127.0.0.1", "DATA_DIR=" + donnees.getPath(), "HOME=" + c.getFilesDir().getPath(), "TMPDIR=" + c.getCacheDir().getPath() };
    System.loadLibrary("node");
    System.loadLibrary("pont");
    Thread t = new Thread(null, () -> demarrer(reglages, new String[] { "node", new File(appli, "server.js").getPath() }), "node", 8 << 20);
    t.start();
  }

  /** Copie les fichiers de l'appli à la première ouverture et après une mise à jour. La clé FF Logs et les données restent. */
  private static void installer(Context c, File ou) throws Exception {
    long v = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).lastUpdateTime;
    SharedPreferences p = c.getSharedPreferences("appli", 0);
    if (p.getLong("version", 0) == v && new File(ou, "server.js").exists()) return;
    effacer(new File(ou, "public"));
    String base = ou.getCanonicalPath() + File.separator;
    byte[] b = new byte[65536];
    try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(c.getAssets().open("appli.zip")))) {
      for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
        File f = new File(ou, e.getName());
        if (!f.getCanonicalPath().startsWith(base)) continue;
        if (e.isDirectory()) { f.mkdirs(); continue; }
        f.getParentFile().mkdirs();
        try (OutputStream o = new FileOutputStream(f)) { for (int n; (n = z.read(b)) > 0; ) o.write(b, 0, n); }
      }
    }
    p.edit().putLong("version", v).commit();
  }

  private static void effacer(File f) {
    File[] l = f.listFiles();
    if (l != null) for (File x : l) effacer(x);
    f.delete();
  }

  static boolean pret() {
    try {
      HttpURLConnection h = (HttpURLConnection) new URL(ADRESSE + "manifest.webmanifest").openConnection();
      h.setConnectTimeout(500); h.setReadTimeout(1500);
      try { return h.getResponseCode() == 200; } finally { h.disconnect(); }
    } catch (IOException e) { return false; }
  }
}
