(() => {
  "use strict";
  const dialog = document.getElementById("cfmiUpdateDialog");
  if (!("serviceWorker" in navigator) || !dialog) return;
  const installButton = document.getElementById("cfmiInstallUpdate");
  const remindButton = document.getElementById("cfmiRemindUpdate");
  const closeButton = document.getElementById("cfmiUpdateClose");
  const versionLabel = document.getElementById("cfmiUpdateVersion");
  const messageLabel = document.getElementById("cfmiUpdateMessage");
  let registration = null;
  let promptTimer = null;
  let checking = false;
  let pendingWorker = null;

  function speakUpdateNotice() {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance("A new update is now available.");
      utterance.lang = "en-GB";
      utterance.rate = 0.94;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.info("CFMI update voice announcement is unavailable in this browser.", error);
    }
  }

  function showUpdate(worker) {
    if (!worker) return;
    if (window.CFMI_isPresentationActive?.()) { pendingWorker = worker; return; }
    if (dialog.open) return;
    if (versionLabel) versionLabel.textContent = "A newer application version has been downloaded.";
    if (messageLabel) messageLabel.textContent = "The update is ready to install. Choose Install update to restart CFMI Bible with the latest improvements, or be reminded later.";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    speakUpdateNotice();
    installButton.onclick = () => {
      installButton.disabled = true;
      installButton.textContent = "INSTALLING…";
      window.__cfmiUpdateInstalling = true;
      worker.postMessage({ type: "CFMI_SKIP_WAITING" });
    };
    const dismiss = () => {
      if (dialog.open && dialog.close) dialog.close();
      else dialog.removeAttribute("open");
      scheduleCheck();
    };
    remindButton.onclick = dismiss;
    closeButton.onclick = dismiss;
  }

  function scheduleCheck() {
    if (promptTimer) clearTimeout(promptTimer);
    promptTimer = setTimeout(() => {
      if (document.visibilityState === "visible") checkForUpdate();
      else scheduleCheck();
    }, 30 * 60 * 1000);
  }

  async function checkForUpdate() {
    if (!registration || checking || !navigator.onLine) { scheduleCheck(); return; }
    checking = true;
    try {
      await registration.update();
      if (registration.waiting && navigator.serviceWorker.controller) showUpdate(registration.waiting);
    } catch (error) {
      console.info("CFMI update check will retry when online.", error);
    } finally {
      checking = false;
      scheduleCheck();
    }
  }

  window.addEventListener("cfmi-presentation-mode-change", event => {
    if (!event.detail?.active && pendingWorker) {
      const worker = pendingWorker;
      pendingWorker = null;
      window.setTimeout(() => showUpdate(worker), 1500);
    }
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // The first service-worker installation should not force a page reload.
    if (!window.__cfmiUpdateInstalling || window.__cfmiUpdateReloading) return;
    window.__cfmiUpdateReloading = true;
    window.location.reload();
  });

  window.addEventListener("load", async () => {
    try {
      registration = await navigator.serviceWorker.getRegistration("./");
      if (!registration) registration = await navigator.serviceWorker.register("./service-worker.js", { scope: "./" });
      if (registration.waiting && navigator.serviceWorker.controller) showUpdate(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showUpdate(registration.waiting || installing);
          }
        });
      });
      // Check promptly on launch, then every 30 minutes while the app remains open.
      setTimeout(checkForUpdate, 2500);
      scheduleCheck();
    } catch (error) {
      console.warn("CFMI could not initialise update notifications:", error);
    }
  });

  window.addEventListener("online", () => { if (registration) checkForUpdate(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && registration) checkForUpdate();
  });
})();
