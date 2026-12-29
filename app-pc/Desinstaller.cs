// Retire XIVStatisfy. Ne supprime que les fichiers de l'appli, par leur nom ; les données ne partent que si on le demande.
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using Microsoft.Win32;

static class Desinstaller {
  // Français sur un Windows en français, anglais ailleurs
  static string T(string fr, string en) { return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "fr" ? fr : en; }
  [STAThread] static void Main(string[] a) {
    string dir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\'), nom = "XIVStatisfy"; bool silence = Array.IndexOf(a, "/silencieux") >= 0;
    if (!File.Exists(Path.Combine(dir, "XIVStatisfy.exe")) || !File.Exists(Path.Combine(dir, "server.js"))) return;
    if (File.Exists(Path.Combine(dir, @"profil\lockfile"))) { if (!silence) MessageBox.Show(T("L'appli est ouverte. Ferme sa fenêtre, puis recommence.", "The app is open. Close its window, then try again."), nom); return; }
    bool tout = false;
    if (!silence) {
      if (MessageBox.Show(T("Désinstaller XIVStatisfy ?", "Uninstall XIVStatisfy?"), nom, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
      tout = MessageBox.Show(T("Supprimer aussi tes données (réglages, notes, photos, clé FF Logs) ?\n\nC'est définitif. Réponds Non pour les garder.", "Also delete your data (settings, notes, photos, FF Logs key)?\n\nThis can't be undone. Answer No to keep it."), nom, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
    }
    foreach (var f in new[] { "server.js", "niveau.js", "social.js", "serveur-langue.js", "jeu3d.js", "package.json", "update-strats.js", "node.exe", "icone.ico", "XIVStatisfy.exe", "CREDITS.md", "LICENCE-node.txt", "jeu.txt", "maj.txt", "erreurs.log" }) Fichier(Path.Combine(dir, f));
    Dossier(Path.Combine(dir, "public"));
    if (tout) { foreach (var f in new[] { "config.json", "occult.txt", ".quetes-act.json" }) Fichier(Path.Combine(dir, f)); Dossier(Path.Combine(dir, "data")); Dossier(Path.Combine(dir, "profil")); }
    // Les raccourcis et l'inscription dans Windows, seulement s'ils visent ce dossier
    foreach (var s in new[] { Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.Programs }) try { var l = Path.Combine(Environment.GetFolderPath(s), nom + ".lnk"); if (File.Exists(l)) { dynamic sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")); string t = sh.CreateShortcut(l).TargetPath; if (string.Equals(t, Path.Combine(dir, "XIVStatisfy.exe"), StringComparison.OrdinalIgnoreCase)) File.Delete(l); } } catch { }
    const string u = @"Software\Microsoft\Windows\CurrentVersion\Uninstall"; try { using (var k = Registry.CurrentUser.OpenSubKey(u, true)) { string ou = null; using (var s = k.OpenSubKey("XIVStatisfy")) if (s != null) ou = s.GetValue("InstallLocation") as string; if (string.Equals(ou, dir, StringComparison.OrdinalIgnoreCase)) k.DeleteSubKeyTree("XIVStatisfy"); } } catch { }
    if (!silence) MessageBox.Show(tout ? T("XIVStatisfy est désinstallée.", "XIVStatisfy has been uninstalled.") : T("XIVStatisfy est désinstallée. Tes données sont gardées dans :\n", "XIVStatisfy has been uninstalled. Your data is kept in:\n") + dir, nom);
    // Ce programme s'efface en dernier, puis le dossier s'il est vide
    Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del \"" + Application.ExecutablePath + "\" & rd \"" + dir + "\"") { CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
  }
  static void Fichier(string f) { try { File.Delete(f); } catch { } }
  static void Dossier(string d) { try { if (Directory.Exists(d)) Directory.Delete(d, true); } catch { } }
}
