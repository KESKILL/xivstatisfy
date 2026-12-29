// Installateur de XIVStatisfy. L'appli est rangée dans ce programme (contenu.zip) : rien n'est téléchargé.
// Les modèles 3D ne sont pas livrés : l'appli les lit dans le jeu installé sur le PC. Ici on cherche seulement où il est.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class Installateur {
  // Français sur un Windows en français, anglais ailleurs
  static string T(string fr, string en) { return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "fr" ? fr : en; }
  const string NOM = "XIVStatisfy", CLE = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\XIVStatisfy";

  /* ----- Où est le jeu ----- */
  static string Jeu(string d) { // accepte le dossier du jeu, ou un dossier juste au-dessus ou en dessous
    if (string.IsNullOrWhiteSpace(d)) return null;
    try { d = Path.GetFullPath(d.Trim().Trim('"')); } catch { return null; }
    for (int i = 0; i < 4 && d != null; i++) { if (File.Exists(Path.Combine(d, @"game\sqpack\ffxiv\040000.win32.index"))) return d; d = Path.GetDirectoryName(d); }
    return null;
  }
  static string Trouver() {
    var l = new List<string>(); string home = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
    try { var m = Regex.Match(File.ReadAllText(Path.Combine(home, @"XIVLauncher\launcherConfigV3.json")), "\"GamePath\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\""); if (m.Success) l.Add(Regex.Unescape(m.Groups[1].Value)); } catch { }
    foreach (var root in new[] { Registry.LocalMachine, Registry.CurrentUser }) foreach (var p in new[] { @"SOFTWARE\WOW6432Node\", @"SOFTWARE\" })
      try { using (var k = root.OpenSubKey(p + @"Microsoft\Windows\CurrentVersion\Uninstall")) if (k != null) foreach (var n in k.GetSubKeyNames()) using (var s = k.OpenSubKey(n)) {
        if (s == null || (s.GetValue("DisplayName") as string ?? "").IndexOf("FINAL FANTASY XIV", StringComparison.OrdinalIgnoreCase) < 0) continue;
        l.Add(s.GetValue("InstallLocation") as string); l.Add((s.GetValue("DisplayIcon") as string ?? "").Split(',')[0]); } } catch { }
    var bases = new List<string>();
    try { using (var k = Registry.CurrentUser.OpenSubKey(@"Software\Valve\Steam")) { var s = k == null ? null : k.GetValue("SteamPath") as string; if (s != null) { bases.Add(s);
      foreach (Match m in Regex.Matches(File.ReadAllText(Path.Combine(s, @"steamapps\libraryfolders.vdf")), "\"path\"\\s+\"([^\"]+)\"")) bases.Add(m.Groups[1].Value.Replace(@"\\", @"\")); } } } catch { }
    try { foreach (var d in DriveInfo.GetDrives()) if (d.DriveType == DriveType.Fixed && d.IsReady) { bases.Add(d.Name + "SteamLibrary"); bases.Add(d.Name + @"Program Files (x86)\Steam");
      foreach (var g in new[] { @"Program Files (x86)\SquareEnix\", @"SquareEnix\", @"Games\", @"Jeux\", "" }) l.Add(d.Name + g + "FINAL FANTASY XIV - A Realm Reborn"); } } catch { }
    foreach (var b in bases) foreach (var g in new[] { "FINAL FANTASY XIV Online", "FINAL FANTASY XIV - A Realm Reborn" }) l.Add(Path.Combine(b, @"steamapps\common", g));
    foreach (var d in l) { var j = Jeu(d); if (j != null) return j; }
    return null;
  }

  /* ----- Installation ----- */
  static bool Occupe(string d) { return File.Exists(Path.Combine(d, @"profil\lockfile")); }
  static bool Nous(string d) { return File.Exists(Path.Combine(d, "XIVStatisfy.exe")) && File.Exists(Path.Combine(d, "server.js")); }
  // Un dossier qui contient déjà autre chose n'est jamais mélangé avec l'appli
  static string Cible(string d) { d = Path.GetFullPath(d.Trim().Trim('"')); return Directory.Exists(d) && !Nous(d) && Directory.GetFileSystemEntries(d).Length > 0 ? Path.Combine(d, NOM) : d; }
  static void Installer(string dir, string jeu, bool bureau, bool menu, bool inscrire, Action<int> avance) {
    if (Occupe(dir)) throw new Exception(T("L'appli est ouverte. Ferme sa fenêtre, puis réessaie.", "The app is open. Close its window, then try again."));
    bool maj = Nous(dir); if (!maj && Directory.Exists(dir) && Directory.GetFileSystemEntries(dir).Length > 0) throw new Exception(T("Ce dossier contient déjà d'autres fichiers. Choisis-en un autre.", "This folder already contains other files. Choose another one."));
    Directory.CreateDirectory(dir);
    if (maj && Directory.Exists(Path.Combine(dir, "public"))) Directory.Delete(Path.Combine(dir, "public"), true); // l'ancienne version des pages ; clé, données et profil restent
    using (var z = new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("contenu.zip"))) {
      int n = 0; foreach (var e in z.Entries) {
        var name = e.FullName.Replace('/', '\\'); if (name.EndsWith("\\")) continue;
        var f = Path.GetFullPath(Path.Combine(dir, name)); if (!f.StartsWith(dir.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase)) continue;
        Directory.CreateDirectory(Path.GetDirectoryName(f)); e.ExtractToFile(f, true); avance(++n * 100 / z.Entries.Count);
      }
    }
    var jf = Path.Combine(dir, "jeu.txt"); if (jeu != null) File.WriteAllText(jf, jeu, new UTF8Encoding(false));
    var exe = Path.Combine(dir, "XIVStatisfy.exe");
    if (bureau) Raccourci(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), exe, dir);
    if (menu) Raccourci(Environment.GetFolderPath(Environment.SpecialFolder.Programs), exe, dir);
    if (inscrire) using (var k = Registry.CurrentUser.CreateSubKey(CLE)) {
      k.SetValue("DisplayName", NOM); k.SetValue("DisplayIcon", exe); k.SetValue("InstallLocation", dir); k.SetValue("DisplayVersion", Application.ProductVersion);
      k.SetValue("UninstallString", "\"" + Path.Combine(dir, "Desinstaller.exe") + "\""); k.SetValue("NoModify", 1); k.SetValue("NoRepair", 1); k.SetValue("EstimatedSize", 95000);
    }
  }
  static void Raccourci(string ou, string exe, string dir) {
    dynamic sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")); dynamic l = sh.CreateShortcut(Path.Combine(ou, NOM + ".lnk"));
    l.TargetPath = exe; l.WorkingDirectory = dir; l.IconLocation = exe + ",0"; l.Description = NOM; l.Save();
  }

  /* ----- Fenêtre ----- */
  static readonly Color Fond = ColorTranslator.FromHtml("#0f1420"), Bloc = ColorTranslator.FromHtml("#1b2338"), Texte = ColorTranslator.FromHtml("#e8ebf3"), Gris = ColorTranslator.FromHtml("#9aa5bd"), Or = ColorTranslator.FromHtml("#d9b25f");
  static Label Lab(Control p, string t, int y, int h, Color c, Font f = null) { var l = new Label { Text = t, Left = 28, Top = y, Width = 524, Height = h, ForeColor = c }; if (f != null) l.Font = f; p.Controls.Add(l); return l; }
  static Button Btn(Control p, string t, int x, int y, int w, bool fort = false) { var b = new Button { Text = t, Left = x, Top = y, Width = w, Height = fort ? 38 : 29, FlatStyle = FlatStyle.Flat, BackColor = fort ? Or : Bloc, ForeColor = fort ? Fond : Texte }; b.FlatAppearance.BorderSize = 0; p.Controls.Add(b); return b; }
  static TextBox Champ(Control p, string t, int y) { var b = new TextBox { Text = t, Left = 28, Top = y, Width = 412, BackColor = Bloc, ForeColor = Texte, BorderStyle = BorderStyle.FixedSingle }; p.Controls.Add(b); return b; }
  static CheckBox Case(Control p, string t, int y) { var c = new CheckBox { Text = t, Left = 30, Top = y, Width = 520, Height = 24, Checked = true, ForeColor = Texte }; p.Controls.Add(c); return c; }
  static string Choisir(string titre, string d) { using (var f = new FolderBrowserDialog { Description = titre, SelectedPath = d }) return f.ShowDialog() == DialogResult.OK ? f.SelectedPath : null; }

  static Form Fenetre(string dirDefaut) {
    var F = new Form { Text = T("Installer XIVStatisfy", "Install XIVStatisfy"), ClientSize = new Size(580, 452), BackColor = Fond, ForeColor = Texte, Font = new Font("Segoe UI", 10), AutoScaleMode = AutoScaleMode.Dpi, AutoScaleDimensions = new SizeF(96, 96), FormBorderStyle = FormBorderStyle.FixedSingle, MaximizeBox = false, StartPosition = FormStartPosition.CenterScreen, Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath) };
    Lab(F, "XIVStatisfy", 20, 42, Or, new Font("Georgia", 20, FontStyle.Bold)); Lab(F, "Version " + Application.ProductVersion.Replace(".0-beta", T(" bêta", " beta")) + T(". Appli de fans, gratuite et non officielle.", ". Fan-made app, free and unofficial."), 64, 24, Gris);
    Lab(F, T("Installer dans", "Install in"), 102, 22, Texte); var dir = Champ(F, dirDefaut, 126); var bd = Btn(F, T("Parcourir", "Browse"), 452, 125, 100);
    Lab(F, T("Dossier de Final Fantasy XIV", "Final Fantasy XIV folder"), 168, 22, Texte); var jeu = Champ(F, Trouver() ?? "", 192); var bj = Btn(F, T("Parcourir", "Browse"), 452, 191, 100);
    var ej = Lab(F, "", 224, 42, Gris); var c1 = Case(F, T("Mettre une icône sur le bureau", "Put an icon on the desktop"), 272); var c2 = Case(F, T("Ajouter au menu Démarrer", "Add to the Start menu"), 298);
    var msg = Lab(F, "", 332, 42, Gris); var bar = new ProgressBar { Left = 28, Top = 380, Width = 524, Height = 6, Visible = false }; F.Controls.Add(bar);
    var ok = Btn(F, T("Installer", "Install"), 412, 396, 140, true); F.AcceptButton = ok; bool fini = false;
    EventHandler etat = (s, e) => ej.Text = Jeu(jeu.Text) != null ? T("Jeu trouvé : les modèles 3D seront lus directement dedans. Rien n'est copié ni téléchargé.", "Game found: 3D models will be read straight from it. Nothing is copied or downloaded.") : T("Jeu non trouvé : l'appli marchera quand même, mais sans les modèles 3D. Tu peux choisir son dossier.", "Game not found: the app will still work, but without the 3D models. You can choose its folder.");
    jeu.TextChanged += etat; etat(null, null);
    bd.Click += (s, e) => { var d = Choisir(T("Où installer XIVStatisfy ?", "Where should XIVStatisfy be installed?"), dir.Text); if (d != null) dir.Text = Cible(d); };
    bj.Click += (s, e) => { var d = Choisir(T("Où est installé Final Fantasy XIV ?", "Where is Final Fantasy XIV installed?"), jeu.Text); if (d != null) jeu.Text = Jeu(d) ?? d; };
    ok.Click += (s, e) => {
      if (fini) { Process.Start("explorer.exe", "\"" + Path.Combine(dir.Text, "XIVStatisfy.exe") + "\""); F.Close(); return; }
      try {
        dir.Text = Cible(dir.Text); ok.Enabled = bd.Enabled = bj.Enabled = false; bar.Visible = true; msg.ForeColor = Gris; msg.Text = T("Installation…", "Installing…"); F.UseWaitCursor = true; F.Refresh();
        Installer(dir.Text, Jeu(jeu.Text), c1.Checked, c2.Checked, true, p => { bar.Value = Math.Min(100, p); Application.DoEvents(); });
        fini = true; msg.Text = T("C'est installé.", "It's installed."); ok.Text = T("Ouvrir l'appli", "Open the app");
      } catch (Exception x) { msg.ForeColor = Color.Salmon; msg.Text = x.Message; bar.Visible = false; bd.Enabled = bj.Enabled = true; }
      F.UseWaitCursor = false; ok.Enabled = true;
    };
    return F;
  }

  // Demandée par l'appli elle-même : on attend qu'elle soit fermée, on remplace ses fichiers, puis on la rouvre. Le dossier du jeu déjà choisi est gardé.
  static int MettreAJour(string dir, int pid) {
    int code = 0; if (!Nous(dir)) return 1;
    try { using (var p = Process.GetProcessById(pid)) p.WaitForExit(20000); } catch { }
    // Tant que les fichiers changent, l'appli attend si on clique sur son icône
    var mx = new Mutex(false, "XIVStatisfyLanceur"); bool pris = false; try { pris = mx.WaitOne(20000); } catch (AbandonedMutexException) { pris = true; }
    try {
      string ou = null; try { using (var k = Registry.CurrentUser.OpenSubKey(CLE)) if (k != null) ou = k.GetValue("InstallLocation") as string; } catch { }
      Installer(dir, File.Exists(Path.Combine(dir, "jeu.txt")) ? null : Trouver(), false, false, string.Equals(ou, dir, StringComparison.OrdinalIgnoreCase), p => { });
      try { File.Delete(Path.Combine(dir, "maj.txt")); } catch { }
    } catch (Exception e) { code = 1; MessageBox.Show(T("La mise à jour n'a pas marché : ", "The update didn't work: ") + e.Message, NOM, MessageBoxButtons.OK, MessageBoxIcon.Warning); }
    if (pris) mx.ReleaseMutex(); mx.Dispose();
    try { Process.Start(new ProcessStartInfo(Path.Combine(dir, "XIVStatisfy.exe"), "/sans-maj") { UseShellExecute = false, WorkingDirectory = dir }); } catch { }
    // Ce programme a été téléchargé dans un dossier à lui, qui s'efface ensuite
    var d = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\'); if (Regex.IsMatch(Path.GetFileName(d), "^XIVStatisfy-[0-9a-f]{32}$"))
      Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del \"" + Application.ExecutablePath + "\" & rd \"" + d + "\"") { CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
    return code;
  }

  [STAThread] static int Main(string[] a) {
    Application.EnableVisualStyles(); string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), NOM); bool silence = false, simple = false; int maj = 0;
    foreach (var x in a) { if (x.StartsWith("/dossier=")) dir = x.Substring(9); else if (x == "/silencieux") silence = true; else if (x == "/sans-raccourci") simple = true; else if (x.StartsWith("/mise-a-jour=")) int.TryParse(x.Substring(13), out maj); }
    if (maj > 0) return MettreAJour(dir, maj);
    if (!silence) { Application.Run(Fenetre(dir)); return 0; }
    try { Installer(Cible(dir), Trouver(), !simple, !simple, !simple, p => { }); return 0; } catch (Exception e) { File.WriteAllText(Path.Combine(Path.GetTempPath(), "xivstatisfy-installation.txt"), e.ToString()); return 1; }
  }
}
