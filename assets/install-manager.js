/* CFMI PWA installation guidance */
(() => {
  "use strict";
  const dialog = document.getElementById("cfmiInstallAppDialog");
  if (!dialog) return;
  const installBtn = document.getElementById("cfmiInstallAppNow");
  const laterBtn = document.getElementById("cfmiInstallAppLater");
  const closeBtn = document.getElementById("cfmiInstallAppClose");
  const instructions = document.getElementById("cfmiInstallInstructions");
  let deferredPrompt = null;
  let promptShown = false;
  const DISMISS_KEY = "cfmi.installPromptDismissedUntil.v1";
  const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;

  function speakInstallNotice() {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        "New update available. Install CFMI Offline Bible on this device."
      );
      utterance.lang = "en-GB";
      utterance.rate = 0.94;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.info("CFMI install voice announcement is unavailable in this browser.", error);
    }
  }

  function showInstructions() {
    const ua = navigator.userAgent || "";
    const ios = /iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /android/i.test(ua);
    const chrome = /chrome|chromium|edg/i.test(ua);
    let text;
    if (ios) {
      text = "On your iPhone or iPad: tap the Share button in Safari, choose Add to Home Screen, then tap Add. Open CFMI Bible from the new home-screen icon.";
    } else if (android) {
      text = "On Android: open the browser menu (⋮), choose Install app or Add to Home screen, then confirm. The CFMI Bible icon will appear on your home screen or app list.";
    } else if (/windows/i.test(navigator.userAgent)) {
      text = "On Windows 10/11: open CFMI in Microsoft Edge or Chrome. Select the Install icon in the address bar, or open the browser menu and choose Apps → Install this site as an app (Edge) or Install page as app (Chrome). Review the permission prompt and confirm. The installed app can be pinned to Start or the taskbar; allow the browser to create a desktop shortcut if offered.";
    } else if (/macintosh|mac os x/i.test(navigator.userAgent)) {
      text = "On a Mac: use Chrome or Edge and select Install in the address bar or browser menu. Confirm the installation. The app will appear in your applications; you can add it to the Dock. Safari users can use File → Add to Dock on supported macOS versions.";
    } else if (chrome) {
      text = "On your computer: use the Install icon in the address bar, or open Chrome’s menu (⋮) and choose Install page as app. Confirm the browser permission prompt. You can then pin the app or create a shortcut using your operating system’s options.";
    } else {
      text = "Open CFMI in a browser that supports app installation. Use the browser menu and choose Install app. Review the browser permission prompt and confirm. If installation is unavailable, choose Create shortcut or Add to Home Screen where supported.";
    }
    instructions.textContent = text;
    instructions.hidden = false;
    installBtn.textContent = deferredPrompt ? "INSTALL CFMI BIBLE" : "SHOW INSTALL STEPS";
  }

  function openDialog() {
    if (promptShown || isStandalone()) return;
    promptShown = true;
    showInstructions();
    try {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } catch (_) {
      dialog.setAttribute("open", "");
    }
    speakInstallNotice();
  }

  function dismissForAWeek() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000)); } catch (_) {}
    if (dialog.close) dialog.close(); else dialog.removeAttribute("open");
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    if (!isStandalone() && !promptShown) {
      // If the fallback dialog is already open, update its primary action.
      if (dialog.open || dialog.hasAttribute("open")) {
        installBtn.textContent = "INSTALL CFMI BIBLE";
      }
    }
  });

  installBtn.addEventListener("click", async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === "accepted") {
          try { localStorage.removeItem(DISMISS_KEY); } catch (_) {}
          if (dialog.close) dialog.close(); else dialog.removeAttribute("open");
        } else {
          showInstructions();
        }
      } catch (error) {
        console.warn("CFMI installation prompt could not be opened.", error);
        showInstructions();
      }
    } else {
      showInstructions();
    }
  });
  laterBtn.addEventListener("click", dismissForAWeek);
  closeBtn.addEventListener("click", dismissForAWeek);
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    try { localStorage.removeItem(DISMISS_KEY); } catch (_) {}
    if (dialog.open && dialog.close) dialog.close();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", event => {
    if (event.matches && dialog.open && dialog.close) dialog.close();
  });

  window.addEventListener("load", () => {
    if (isStandalone()) return;
    let dismissedUntil = 0;
    try { dismissedUntil = Number(localStorage.getItem(DISMISS_KEY) || 0); } catch (_) {}
    if (dismissedUntil > Date.now()) return;
    // Allow the PWA install event and initial app rendering to settle first.
    window.setTimeout(openDialog, 6500);
  });
})();
