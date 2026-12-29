// XIVStatisfy pour Windows : démarre le serveur sans fenêtre noire, ouvre l'appli dans sa propre fenêtre,
// puis arrête le serveur quand la fenêtre est fermée. Compilé par installer.js avec le compilateur fourni par Windows.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class Lanceur {
  // Français sur un Windows en français, anglais ailleurs
  static string T(string fr, string en) { return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "fr" ? fr : en; }
  const int PORT = 8117;
  static readonly string Url = "http://localhost:" + PORT + "/";
  static readonly string Dir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');

  // Le serveur est rattaché à ce programme : Windows le ferme avec lui, même en cas de plantage
  [StructLayout(LayoutKind.Sequential)] struct Basic { public long a, b; public uint Flags; public UIntPtr c, d; public uint e; public UIntPtr f; public uint g, h; }
  [StructLayout(LayoutKind.Sequential)] struct Ext { public Basic B; public ulong i1, i2, i3, i4, i5, i6; public UIntPtr m1, m2, m3, m4; }
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr a, string n);
  [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr j, int c, ref Ext i, int l);
  [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr j, IntPtr p);

  static bool Ready() {
    try { var r = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + PORT + "/manifest.webmanifest"); r.Timeout = 1500; r.Proxy = null;
      using (var a = r.GetResponse()) using (var s = new StreamReader(a.GetResponseStream())) return s.ReadToEnd().Contains("XIVStatisfy"); }
    catch { return false; }
  }
  static string Browser() {
    foreach (var exe in new[] { "msedge.exe", "chrome.exe" }) foreach (var root in new[] { Registry.LocalMachine, Registry.CurrentUser })
      using (var k = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exe)) { var p = k == null ? null : k.GetValue("") as string; if (p != null && File.Exists(p.Trim('"'))) return p.Trim('"'); }
    return null;
  }
  static Process Window(string exe) {
    return Process.Start(new ProcessStartInfo(exe, "--app=" + Url + " --user-data-dir=\"" + Path.Combine(Dir, "profil") + "\" --no-first-run --no-default-browser-check --disable-background-mode --window-size=1320,900") { UseShellExecute = false });
  }
  static void Error(string t) { MessageBox.Show(t, "XIVStatisfy", MessageBoxButtons.OK, MessageBoxIcon.Warning); }

  // La fenêtre de l'appli déjà ouverte, s'il y en a une
  delegate bool Each(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each e, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out int pid);
  static IntPtr Opened() {
    var r = IntPtr.Zero; var s = new StringBuilder(200);
    EnumWindows((h, l) => { if (!IsWindowVisible(h)) return true; GetWindowText(h, s, 200); if (s.ToString() != "XIVStatisfy") return true;
      int pid; GetWindowThreadProcessId(h, out pid); try { var n = Process.GetProcessById(pid).ProcessName; if (n == "msedge" || n == "chrome") { r = h; return false; } } catch { } return true; }, IntPtr.Zero);
    return r;
  }
  // Le navigateur garde ce fichier tant qu'il se sert du profil : plus fiable que d'attendre un seul programme, qui peut se relancer
  static bool Busy() { return File.Exists(Path.Combine(Dir, "profil", "lockfile")); }

  static IntPtr job;
  static Process Server() {
    var si = new ProcessStartInfo(Path.Combine(Dir, "node.exe"), "server.js") { WorkingDirectory = Dir, UseShellExecute = false, CreateNoWindow = true };
    si.EnvironmentVariables["PORT"] = PORT.ToString(); si.EnvironmentVariables["HOST"] = "127.0.0.1"; // visible de ce PC seulement
    var p = Process.Start(si); AssignProcessToJobObject(job, p.Handle); return p;
  }

  [STAThread] static void Main() {
    using (var mx = new Mutex(false, "XIVStatisfyLanceur")) {
      var exe = Browser(); if (exe == null) { Error(T("Il faut Microsoft Edge ou Google Chrome pour afficher l'appli.", "Microsoft Edge or Google Chrome is needed to show the app.")); return; }
      // Déjà ouverte : on montre la fenêtre. En train de se fermer : on attend la fin, puis on démarre normalement.
      var t = DateTime.Now; bool mine = false;
      while (!mine) {
        try { mine = mx.WaitOne(300); } catch (AbandonedMutexException) { mine = true; }
        if (mine) break;
        var h = Opened(); if (h != IntPtr.Zero) { Thread.Sleep(900); if (Opened() == h) { if (IsIconic(h)) ShowWindow(h, 9); SetForegroundWindow(h); return; } }
        if ((DateTime.Now - t).TotalSeconds > 30) { Error(T("L'appli n'a pas fini de se fermer. Réessaie dans un instant.", "The app hasn't finished closing. Try again in a moment.")); return; }
      }
      for (int i = 0; i < 40 && Busy() && Opened() == IntPtr.Zero; i++) Thread.Sleep(250);
      job = CreateJobObject(IntPtr.Zero, null);
      var x = new Ext(); x.B.Flags = 0x2000; SetInformationJobObject(job, 9, ref x, Marshal.SizeOf(x));
      Process srv = null;
      if (!Ready()) {
        try { srv = Server(); } catch (Exception e) { Error(T("Le serveur de l'appli n'a pas démarré : ", "The app's server didn't start: ") + e.Message); return; }
        int n = 0; while (!Ready() && n++ < 80 && !srv.HasExited) Thread.Sleep(200);
        if (!Ready()) { try { srv.Kill(); } catch { } Error(T("L'appli n'a pas réussi à démarrer. Le port ", "The app couldn't start. Port ") + PORT + T(" est peut-être déjà pris par un autre programme.", " may already be used by another program.")); return; }
      }
      var w = Window(exe); for (int i = 0; i < 60 && !Busy(); i++) Thread.Sleep(250);
      // Tant que la fenêtre est là, le serveur doit tourner : on le relance s'il s'arrête
      int gone = 0, tries = 0;
      while (gone < 4) {
        Thread.Sleep(400); gone = Busy() || !w.HasExited ? 0 : gone + 1;
        if (gone == 0 && (srv == null ? tries % 10 == 9 && !Ready() : srv.HasExited)) { try { srv = Server(); } catch { } Thread.Sleep(1500); }
        tries++;
      }
      if (srv != null && !srv.HasExited) try { srv.Kill(); } catch { }
      GC.KeepAlive(job); mx.ReleaseMutex();
    }
  }
}
