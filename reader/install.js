"use strict";

{
  const instructions = document.querySelector("#install-instructions");
  const install = document.querySelector("#install-button");
  const status = document.querySelector("#offline-status");
  const update = document.querySelector("#apply-update");
  const mode = matchMedia("(display-mode: standalone)");
  const ua = navigator.userAgent;
  const appleMobile = /iPhone|iPad|iPod/.test(ua)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let promptEvent;
  let installed = false;
  let workerRegistration;
  let reloading = false;

  function showInstallOptions() {
    install.hidden = !promptEvent || installed || mode.matches || navigator.standalone;
    if (installed || mode.matches || navigator.standalone) {
      instructions.textContent = "22 Signals is installed on this device.";
    } else if (!install.hidden) {
      instructions.textContent = "Install 22 Signals for quick access and offline reading.";
    } else if (appleMobile) {
      instructions.textContent = "Open 22 Signals in Safari. In the Share menu, choose Add to Home Screen.";
    } else if (/Android/.test(ua)) {
      instructions.textContent = "Open your browser menu and choose Install app or Add to Home screen, if offered.";
    } else if (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) {
      instructions.textContent = "In Safari on Mac, choose File, then Add to Dock, if available.";
    } else if (/Chrome|Chromium|Edg/.test(ua)) {
      instructions.textContent = "Look for the install icon in the address bar or the Install option in your browser menu.";
    } else {
      instructions.textContent = "You can keep reading in this browser. To install, open the publication in Safari, Chrome, or Edge.";
    }
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    showInstallOptions();
  });

  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = null;
    showInstallOptions();
  });

  mode.addEventListener?.("change", showInstallOptions);
  showInstallOptions();

  install.addEventListener("click", async () => {
    if (!promptEvent) return;
    const pending = promptEvent;
    promptEvent = null;
    try {
      const result = await pending.prompt();
      if (result?.outcome === "accepted") installed = true;
    } catch {
      // Browser-provided installation instructions remain available.
    }
    showInstallOptions();
  });

  async function configureOffline() {
    const script = document.querySelector('meta[name="signals-service-worker"]')?.content;
    if (!script || !("serviceWorker" in navigator) || !window.isSecureContext) {
      status.textContent = "Offline reading is unavailable in this view.";
      return;
    }

    status.textContent = "Preparing offline reading…";
    try {
      const scope = document.querySelector('meta[name="signals-worker-scope"]')?.content;
      workerRegistration = await navigator.serviceWorker.register(script, scope ? { scope } : undefined);
      const refresh = (worker = workerRegistration.installing) => {
        if (workerRegistration.waiting && navigator.serviceWorker.controller) {
          status.textContent = "An updated edition is ready.";
          update.hidden = false;
        } else if (navigator.serviceWorker.controller) {
          status.textContent = "This edition is ready to read offline.";
        } else if (worker?.state === "redundant") {
          status.textContent = "Offline setup was interrupted. Reconnect and reload to try again.";
        }
      };

      function watchInstalling() {
        const worker = workerRegistration.installing;
        worker?.addEventListener("statechange", () => refresh(worker));
        refresh(worker);
      }

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloading) location.reload();
        else refresh();
      });
      workerRegistration.addEventListener("updatefound", watchInstalling);
      watchInstalling();
      navigator.serviceWorker.ready.then(refresh);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && navigator.onLine) workerRegistration.update().catch(() => {});
      });
    } catch {
      status.textContent = "Offline setup was interrupted. Reconnect and reload to try again.";
    }
  }

  update.addEventListener("click", () => {
    if (!workerRegistration?.waiting) return;
    reloading = true;
    workerRegistration.waiting.postMessage("ACTIVATE_UPDATE");
    update.disabled = true;
  });

  configureOffline();
}
