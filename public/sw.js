// Service worker : garde l'interface en cache pour qu'elle s'ouvre vite (et hors ligne).
const CACHE = "xivstatisfy-v195";
const SHELL = ["/", "/index.html", "/style.css", "/reglages.js", "/tools.js", "/images.js", "/subs.js", "/lost.js", "/logos.js", "/points.js", "/craftsim.js", "/craftui.js", "/recolte.js", "/ilesim.js", "/ile.js", "/level.js", "/devises.js", "/assist.js", "/chasse.js", "/ba.js", "/drs.js", "/ft.js", "/ftm.js", "/car.js", "/jobs.js", "/bis.js", "/guides.js", "/donjons.js", "/howto.js", "/looks.js", "/objets.js", "/quetes.js", "/liens.js", "/pano.js", "/anim3d.js", "/effets3d.js", "/modele3d.js", "/modeles.js", "/apercu3d.js", "/alertes.js", "/soir.js", "/amis.js", "/app.js", "/retour.js", "/nav.js", "/anim.js", "/maj.js", "/icon.svg", "/manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Clic sur une notification : on revient sur l'appli, à la page concernée
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((l) => {
    const c = l.find((x) => x.visibilityState === "visible") || l[0];
    if (!c) return self.clients.openWindow("/");
    c.postMessage({ go: e.notification.data?.go || "" });
    return c.focus();
  }));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Réseau d'abord, cache en secours
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match(url.pathname.startsWith("/en") ? "/en/" : "/index.html")))
  );
});
