// ============================================================================
// Iron Ledger — Registro del Service Worker (PWA / soporte offline)
// ============================================================================
export function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").catch((err) => {
        console.warn("No se pudo registrar el service worker:", err);
      });
    });
  }
}
