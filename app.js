// Register the offline service worker. This requires HTTPS (GitHub Pages provides HTTPS).
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(error => console.warn("Offline caching could not be enabled:", error));
  });
}