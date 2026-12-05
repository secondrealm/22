"use strict";

{
  const book = document.querySelector("#book");
  const leaves = Array.from(book.children);
  const pages = leaves.map((leaf) => leaf.querySelector(".page"));
  const previous = document.querySelector("#previous");
  const next = document.querySelector("#next");
  const status = document.querySelector("#reading-status");
  const contents = document.querySelector("#contents-list");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "secondrealm.22.last-page";
  const legacyStorageKey = "secondrealm.signals.last-page";

  let index = 0;
  let destination;
  let settleTimer;

  function currentId(id) {
    if (id === "back-cover") return "copyright";
    return id?.replace(/^signal-(\d{2})$/, "entry-$1");
  }

  function hashIndex() {
    const id = currentId(location.hash.slice(1));
    return pages.findIndex((page) => page.id === id);
  }

  function savedIndex() {
    try {
      const id = currentId(localStorage.getItem(storageKey) ?? localStorage.getItem(legacyStorageKey));
      return pages.findIndex((page) => page.id === id);
    } catch {
      return -1;
    }
  }

  function normalizeHash(position) {
    if (position < 0 || location.protocol === "file:") return;
    const hash = `#${pages[position].id}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }

  const entries = pages.map((page) => {
    const entry = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${page.id}`;
    const label = page.id === "cover" ? "Cover" : page.getAttribute("aria-label");
    const raised = page.querySelector("h2 sup")?.textContent.trim();
    const start = raised ? label.indexOf(raised) : -1;
    if (start < 0) {
      link.textContent = label;
    } else {
      const title = document.createElement("span");
      const sup = document.createElement("sup");
      sup.textContent = raised;
      title.append(label.slice(0, start), sup, label.slice(start + raised.length));
      link.append(title);
      link.setAttribute("aria-label", label);
    }
    entry.append(link);
    contents.append(entry);
    return link;
  });

  function showCurrentPage() {
    clearTimeout(settleTimer);
    const target = destination;
    destination = undefined;
    const visible = Math.max(0, Math.min(pages.length - 1, Math.round(book.scrollLeft / book.clientWidth)));
    if (index === visible && !target && status.textContent) return;

    const wasReading = leaves[index].contains(document.activeElement);
    leaves[visible].inert = false;
    if (target?.focus || (wasReading && visible !== index)) pages[visible].focus({ preventScroll: true });
    leaves.forEach((leaf, position) => { leaf.inert = position !== visible; });
    entries[index].removeAttribute("aria-current");
    index = visible;
    entries[index].setAttribute("aria-current", "location");
    previous.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === pages.length - 1));
    status.textContent = `${pages[index].getAttribute("aria-label")}. Page ${index + 1} of ${pages.length}.`;
    try {
      localStorage.setItem(storageKey, pages[index].id);
    } catch {
      // The reader still works when storage is blocked.
    }
    if (target?.history === "none" || location.protocol === "file:") return;
    const hash = `#${pages[index].id}`;
    if (location.hash !== hash) {
      if (target?.history === "push") history.pushState(null, "", hash);
      else history.replaceState(null, "", hash);
    }
  }

  function navigate(position, { instant = false, focus = false, history = "replace" } = {}) {
    const target = Math.max(0, Math.min(pages.length - 1, position));
    destination = { index: target, focus, history };
    book.scrollTo({ left: leaves[target].offsetLeft - leaves[0].offsetLeft,
      behavior: instant || motion.matches ? "instant" : "smooth" });
    if (Math.abs(book.scrollLeft - (leaves[target].offsetLeft - leaves[0].offsetLeft)) < 2) showCurrentPage();
  }

  function step(direction) {
    const current = destination?.index ?? index;
    if (current + direction >= 0 && current + direction < pages.length) navigate(current + direction);
  }

  document.body.classList.add("reader-active");
  document.querySelector(".navigation").hidden = false;
  document.querySelector(".reader-header").hidden = false;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const linkedPage = hashIndex();
  normalizeHash(linkedPage);
  navigate(linkedPage >= 0 ? linkedPage : Math.max(0, savedIndex()), { instant: true, history: "none" });

  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  book.addEventListener("scrollend", showCurrentPage);
  book.addEventListener("scroll", () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(showCurrentPage, 160);
  }, { passive: true });

  function restoreLink() {
    const target = hashIndex();
    normalizeHash(target);
    navigate(Math.max(0, target), { instant: true, history: "none" });
  }

  window.addEventListener("popstate", restoreLink);
  window.addEventListener("hashchange", restoreLink);
  entries.forEach((link, position) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      document.querySelector("#publication-menu").close();
      navigate(position, { instant: true, focus: true, history: "push" });
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || document.querySelector("#publication-menu").open || window.getSelection()?.toString()) return;

    switch (event.key) {
      case "ArrowLeft": step(-1); break;
      case "ArrowRight": step(1); break;
      case "Home": navigate(0); break;
      case "End": navigate(pages.length - 1); break;
      default: return;
    }
    event.preventDefault();
  });
}
