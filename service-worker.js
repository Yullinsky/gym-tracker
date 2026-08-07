// ============================================================================
// Iron Ledger — Service Worker
// ============================================================================
// Estrategia:
//  - Peticiones a Supabase (datos en vivo): siempre van a la red, nunca se
//    cachean, para no mostrar datos desactualizados ni interferir con auth.
//  - Navegación (HTML): "network-first" con fallback a caché, así siempre
//    se ve la versión más reciente cuando hay conexión, y la última
//    guardada cuando no la hay.
//  - Resto de GET (CSS/JS/fuentes/íconos/CDNs de Bootstrap, Chart.js, etc.):
//    "cache-first" y se actualiza la caché en segundo plano.
// ============================================================================

const CACHE_VERSION = "iron-ledger-v2";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./dashboard.html",
  "./workout.html",
  "./progress.html",
  "./measurements.html",
  "./exercises.html",
  "./profile.html",
  "./reset-password.html",
  "./routines.html",
  "./routine-detail.html",
  "./shared-routine.html",
  "./session-detail.html",
  "./admin.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/config.js",
  "./js/supabaseClient.js",
  "./js/auth.js",
  "./js/shell.js",
  "./js/exercises.js",
  "./js/sessions.js",
  "./js/measurements.js",
  "./js/charts.js",
  "./js/utils.js",
  "./js/pwa.js",
  "./js/volume.js",
  "./js/volumeTargets.js",
  "./js/routines.js",
  "./js/progressRing.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isSupabaseRequest(url) {
  return url.hostname.endsWith(".supabase.co");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (isSupabaseRequest(url)) return; // deja pasar a la red sin interceptar

  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req));
    return;
  }

  event.respondWith(cacheFirst(req));
});

async function networkFirst(req) {
  try {
    const fresh = await fetch(req);
    const cache = await caches.open(CACHE_VERSION);
    cache.put(req, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await caches.match(req);
    return cached || caches.match("./dashboard.html");
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) {
    // refresca en segundo plano sin bloquear la respuesta
    fetch(req)
      .then((fresh) => caches.open(CACHE_VERSION).then((cache) => cache.put(req, fresh)))
      .catch(() => {});
    return cached;
  }
  try {
    const fresh = await fetch(req);
    const cache = await caches.open(CACHE_VERSION);
    cache.put(req, fresh.clone());
    return fresh;
  } catch (err) {
    return cached;
  }
}
