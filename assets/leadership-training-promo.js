/* CFMI Leadership Training promotion
   First advert after 60 seconds of active Bible-app use.
   "Remind me later" and "Enter training" schedule the next advert
   after 30 additional minutes of active use. "Already enrolled"
   permanently opts this browser/device out.
*/
(() => {
  "use strict";
  const TRAINING_URL = "https://tongaigodfreymapiye-collab.github.io/cfmi-leadership-training/";
  const STORAGE = {
    enrolled: "cfmiLeadershipTrainingEnrolled",
    activeSeconds: "cfmiLeadershipTrainingActiveSeconds",
    nextPromptAt: "cfmiLeadershipTrainingNextPromptAt"
  };
  const FIRST_PROMPT_SECONDS = 60;
  const REMINDER_SECONDS = 30 * 60;
  const dialog = document.getElementById("leadershipTrainingDialog");
  if (!dialog) return;

  const readNumber = (key, fallback) => {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  let activeSeconds = readNumber(STORAGE.activeSeconds, 0);
  let nextPromptAt = readNumber(STORAGE.nextPromptAt, FIRST_PROMPT_SECONDS);
  let tickCount = 0;
  let dialogOpen = false;

  const readerIsActive = () => {
    const reader = document.getElementById("reader");
    return document.visibilityState === "visible" &&
      !!reader && !reader.classList.contains("hidden");
  };

  const openDialog = () => {
    if (dialogOpen || localStorage.getItem(STORAGE.enrolled) === "yes") return;
    dialogOpen = true;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.classList.add("cfmi-dialog-fallback-open");
      dialog.setAttribute("open", "");
      document.body.classList.add("cfmi-dialog-fallback-active");
    }
  };

  const closeDialog = () => {
    dialogOpen = false;
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.classList.remove("cfmi-dialog-fallback-open");
      dialog.removeAttribute("open");
      document.body.classList.remove("cfmi-dialog-fallback-active");
    }
  };

  const scheduleReminder = () => {
    nextPromptAt = activeSeconds + REMINDER_SECONDS;
    localStorage.setItem(STORAGE.nextPromptAt, String(nextPromptAt));
    closeDialog();
  };

  document.getElementById("leadershipRemindLater")?.addEventListener("click", scheduleReminder);
  document.getElementById("closeLeadershipTraining")?.addEventListener("click", scheduleReminder);
  document.getElementById("leadershipAlreadyEnrolled")?.addEventListener("click", () => {
    localStorage.setItem(STORAGE.enrolled, "yes");
    localStorage.removeItem(STORAGE.nextPromptAt);
    closeDialog();
  });

  // Opening the course is not treated as confirmed enrolment; offer a later
  // reminder unless the user marks themselves as already enrolled.
  dialog.querySelectorAll('a[href="' + TRAINING_URL + '"]').forEach(link => {
    link.addEventListener("click", () => {
      scheduleReminder();
    });
  });

  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    scheduleReminder();
  });

  // Count foreground time only while the Bible reader is in use.
  window.setInterval(() => {
    if (!readerIsActive() || localStorage.getItem(STORAGE.enrolled) === "yes") return;
    activeSeconds += 1;
    tickCount += 1;
    if (tickCount >= 10) {
      localStorage.setItem(STORAGE.activeSeconds, String(activeSeconds));
      tickCount = 0;
    }
    if (!dialogOpen && activeSeconds >= nextPromptAt) openDialog();
  }, 1000);

  // The permanent menu links work independently of the timed promotion.
  document.querySelectorAll(
    "#leadershipTrainingQuickBtn, .leadership-training-side-link"
  ).forEach(link => {
    link.addEventListener("click", () => {
      // The link itself opens the course in a new tab.
    });
  });
})();
