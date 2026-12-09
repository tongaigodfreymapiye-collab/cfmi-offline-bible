/* CFMI donation controls - loaded independently from the Bible reader core. */
(function () {
  "use strict";

  function byId(id) {
    return document.getElementById(id);
  }

  function showDialog(id) {
    var dialog = byId(id);
    if (!dialog) {
      window.alert("EcoCash short code: *151*2*7*005293# | Merchant code: 005293");
      return false;
    }

    // Prefer the native modal dialog API.
    if (typeof dialog.showModal === "function" && !dialog.open) {
      try {
        dialog.showModal();
        return true;
      } catch (error) {
        console.warn("Native donation dialog unavailable; using fallback.", error);
      }
    }

    // Fallback for older or restricted browsers where showModal() fails.
    dialog.classList.add("cfmi-dialog-fallback-open");
    dialog.setAttribute("open", "");
    document.body.classList.add("cfmi-dialog-fallback-active");
    return true;
  }

  function hideDialog(id) {
    var dialog = byId(id);
    if (!dialog) return;

    if (dialog.open && typeof dialog.close === "function") {
      try {
        dialog.close();
      } catch (error) {
        dialog.removeAttribute("open");
      }
    } else {
      dialog.removeAttribute("open");
    }

    dialog.classList.remove("cfmi-dialog-fallback-open");
    document.body.classList.remove("cfmi-dialog-fallback-active");
  }

  function openDonationInfo() {
    return showDialog("donationInfoDialog");
  }

  function copyEcoCashCode(button) {
    var code = "*151*2*7*005293#";
    var original = button.textContent;

    function completed() {
      button.textContent = "Copied";
      window.setTimeout(function () {
        button.textContent = original || "Copy USSD code";
      }, 2200);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(completed).catch(function () {
        fallbackCopy(code, button);
      });
    } else {
      fallbackCopy(code, button);
    }
  }

  function fallbackCopy(text, button) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();

    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    area.remove();

    if (copied) {
      button.textContent = "Copied";
      window.setTimeout(function () {
        button.textContent = "Copy USSD code";
      }, 2200);
    } else {
      button.textContent = text;
    }
  }

  // Delegated click handling works for both the welcome page and reader toolbar.
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    if (target.closest("#welcomeDonateBtn, #donateQuickBtn")) {
      event.preventDefault();
      openDonationInfo();
      return;
    }

    if (target.closest("#closeDonationInfo")) {
      event.preventDefault();
      hideDialog("donationInfoDialog");
      return;
    }

    if (target.closest("#closeDonationPrompt")) {
      event.preventDefault();
      try {
        localStorage.setItem("cfmi.donation.remindNext", "1");
      } catch (error) {}
      hideDialog("donationPromptDialog");
      return;
    }

    if (target.closest("#donationPromptNow")) {
      event.preventDefault();
      hideDialog("donationPromptDialog");
      openDonationInfo();
      return;
    }

    if (target.closest("#donationPromptNext")) {
      event.preventDefault();
      try {
        localStorage.setItem("cfmi.donation.remindNext", "1");
      } catch (error) {}
      hideDialog("donationPromptDialog");
      return;
    }

    if (target.closest("#copyEcoCashCode")) {
      event.preventDefault();
      copyEcoCashCode(target.closest("#copyEcoCashCode"));
    }
  });

  ["donationInfoDialog", "donationPromptDialog"].forEach(function (id) {
    var dialog = byId(id);
    if (!dialog) return;

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) hideDialog(id);
    });

    dialog.addEventListener("cancel", function () {
      dialog.classList.remove("cfmi-dialog-fallback-open");
      document.body.classList.remove("cfmi-dialog-fallback-active");
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    ["donationInfoDialog", "donationPromptDialog"].forEach(function (id) {
      var dialog = byId(id);
      if (dialog && dialog.classList.contains("cfmi-dialog-fallback-open")) {
        hideDialog(id);
      }
    });
  });

  window.CFMI_DONATION_UI = {
    open: openDonationInfo,
    close: hideDialog
  };
})();
