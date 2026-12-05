"use strict";

const book = document.querySelector("#book");
const leaves = Array.from(book.children);
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const status = document.querySelector("#reading-status");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

let index = 0;
let destination = null;
let settleTimer;

function showCurrentPage() {
  clearTimeout(settleTimer);
  const visible = Math.min(leaves.length - 1, Math.round(book.scrollLeft / book.clientWidth));
  if (visible === index && destination === null && status.textContent) return;

  const wasReading = leaves[index].contains(document.activeElement);
  const page = leaves[visible].querySelector(".page");

  leaves[visible].inert = false;
  if (wasReading && visible !== index) page.focus({ preventScroll: true });
  leaves.forEach((leaf, position) => { leaf.inert = position !== visible; });
  index = visible;
  destination = null;
  previous.setAttribute("aria-disabled", String(index === 0));
  next.setAttribute("aria-disabled", String(index === leaves.length - 1));
  status.textContent = `${page.getAttribute("aria-label")}. Page ${index + 1} of ${leaves.length}.`;
}

function navigate(position) {
  const target = Math.max(0, Math.min(leaves.length - 1, position));
  if (target === (destination ?? index)) return;
  destination = target;
  book.scrollTo({ left: target * book.clientWidth, behavior: motion.matches ? "instant" : "smooth" });
}

function step(direction) {
  navigate((destination ?? index) + direction);
}

document.body.classList.add("reader-active");
document.querySelector(".navigation").hidden = false;
showCurrentPage();
previous.addEventListener("click", () => step(-1));
next.addEventListener("click", () => step(1));

book.addEventListener("scrollend", showCurrentPage);
book.addEventListener("scroll", () => {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(showCurrentPage, 140);
}, { passive: true });

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (window.getSelection()?.toString()) return;

  switch (event.key) {
    case "ArrowLeft": step(-1); break;
    case "ArrowRight": step(1); break;
    case "Home": navigate(0); break;
    case "End": navigate(leaves.length - 1); break;
    default: return;
  }

  event.preventDefault();
});
