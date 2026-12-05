"use strict";

{
  const dialog = document.querySelector("#publication-menu");
  const opener = document.querySelector("#open-menu");
  const closer = document.querySelector("#close-menu");
  const back = document.querySelector("#menu-back");
  const title = document.querySelector("#menu-title");
  const status = document.querySelector("#menu-status");
  const share = document.querySelector("#share-publication");
  const shareField = document.querySelector("#share-url");
  let returnTo;

  const titles = {
    home: "22", contents: "Contents", install: "Install on device",
    share: "Share publication", about: "About this edition",
  };
  const panels = Array.from(dialog.querySelectorAll(".menu-panel"));

  function showPanel(name, { focus = true } = {}) {
    panels.forEach((panel) => { panel.hidden = panel.id !== `menu-${name}`; });
    back.hidden = name === "home";
    title.textContent = titles[name];
    status.textContent = "";
    if (!focus) return;
    if (name === "home" && returnTo) returnTo.focus();
    else title.focus();
    if (name === "contents") {
      dialog.querySelector('[aria-current="location"]')?.scrollIntoView({ block: "nearest" });
    }
  }

  opener.addEventListener("click", () => {
    returnTo = null;
    showPanel("home", { focus: false });
    dialog.showModal();
    closer.focus();
  });
  document.querySelector("#open-contents").addEventListener("click", () => {
    returnTo = null;
    showPanel("contents", { focus: false });
    dialog.showModal();
    showPanel("contents");
  });
  closer.addEventListener("click", () => dialog.close());
  back.addEventListener("click", () => showPanel("home"));
  dialog.addEventListener("pointerdown", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.querySelectorAll("[data-panel]").forEach((button) => {
    button.addEventListener("click", () => {
      returnTo = button;
      showPanel(button.dataset.panel);
    });
  });

  function shareURL() {
    const configured = document.querySelector('meta[name="publication-share-url"]')?.content;
    if (configured) return configured;
    const url = new URL(location.href);
    url.hash = "";
    url.search = "";
    url.pathname = url.pathname.replace(/index\.html$/, "");
    return url.href;
  }

  const nativeShare = document.querySelector("#native-share");
  share.addEventListener("click", () => {
    returnTo = share;
    shareField.value = shareURL();
    nativeShare.hidden = !navigator.share || !/^https?:/.test(shareField.value);
    showPanel("share");
  });

  nativeShare.addEventListener("click", async () => {
    try {
      await navigator.share({ title: "22: a manifesto (sorta)", url: shareField.value });
      dialog.close();
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "Choose Copy link to share this publication.";
    }
  });

  const pdf = document.querySelector("#download-edition");
  pdf.addEventListener("click", async (event) => {
    if (!navigator.serviceWorker?.controller || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    // Browser-managed downloads may bypass the worker. Fall back to the precached copy.
    event.preventDefault();
    try {
      const online = navigator.onLine ? await fetch(pdf.href).catch(() => null) : null;
      const response = online?.ok ? online : await fetch(pdf.dataset.offlineHref);
      if (!response.ok) throw Error("PDF unavailable");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = pdf.download;
      link.hidden = true;
      dialog.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      status.textContent = "The PDF could not be downloaded. Reconnect and try again.";
    }
  });

  document.querySelector("#copy-link").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareField.value);
      status.textContent = "Link copied.";
    } catch {
      shareField.focus();
      shareField.select();
      status.textContent = "The link is selected. Use your device’s Copy command.";
    }
  });
}
