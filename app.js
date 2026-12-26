"use strict";

const $ = selector => document.querySelector(selector);
const menu = $(".menu");
const nav = $("#navigation");
menu.hidden = false;
nav.classList.add("enhanced");

function toggleNav(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => toggleNav(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleNav(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleNav(false);
    menu.focus();
  }
});

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
const viewer = $("dialog");
const viewport = $(".viewport");
const steps = $(".stepper");
let current = 0;

function select(index, focus = false) {
  current = (index + tabs.length) % tabs.length;
  tabs.forEach((tab, i) => {
    const active = i === current;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
  });
  const title = panels[current].querySelector("strong").textContent;
  steps.querySelector("span").textContent = "0" + (current + 1) + " / 04";
  steps.querySelector("span").setAttribute("aria-label", title + ", " + (current + 1) + " of 4");
  if (focus) tabs[current].focus();
}

function setZoom(actual) {
  viewport.classList.toggle("actual", actual);
  $("#zoom").textContent = actual ? "Fit to screen" : "Actual size";
  viewport.scrollTo(0, 0);
}

function expand() {
  const panel = panels[current];
  const image = panel.querySelector("img");
  $("#image-title").textContent = panel.querySelector("strong").textContent;
  $("dialog img").src = image.src;
  $("dialog img").alt = image.alt;
  setZoom(false);
  viewer.showModal();
  $("#zoom").hidden = viewport.clientWidth >= image.naturalWidth && image.complete;
}

tabs.forEach((tab, index) => {
  const panel = panels[index];
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  panel.querySelector("img").addEventListener("click", expand);
  tab.addEventListener("click", () => select(index));
  tab.addEventListener("keydown", event => {
    const row = matchMedia("(max-width:800px)").matches ? 2 : 1;
    const keys = {
      ArrowLeft:index - 1, ArrowRight:index + 1,
      ArrowUp:index - row, ArrowDown:index + row,
      Home:0, End:tabs.length - 1
    };
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      select(keys[event.key], true);
    }
  });
});
select(0);
$(".tour-tools").hidden = steps.hidden = false;
steps.firstElementChild.addEventListener("click", () => select(current - 1));
steps.lastElementChild.addEventListener("click", () => select(current + 1));
$(".expand").addEventListener("click", expand);
$("#zoom").addEventListener("click", () => setZoom(!viewport.classList.contains("actual")));
$("#close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});

// Local file verification. The size guard also bounds the read on accidental large selections.
const archive = $("#archive");
const result = $("#result");
if (window.crypto?.subtle && window.File?.prototype.arrayBuffer) {
  $("#local-check").hidden = false;
  $("#choose").addEventListener("click", () => archive.click());
  archive.addEventListener("change", async () => {
    const file = archive.files[0];
    if (!file) return;
    archive.value = "";
    $("#choose").disabled = true;
    result.classList.remove("error");
    result.textContent = "Checking " + file.name + "…";
    try {
      const bytes = file.size === 4777257
        ? await crypto.subtle.digest("SHA-256", await file.arrayBuffer()) : null;
      const hash = bytes && Array.from(new Uint8Array(bytes),
        byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
      const match = hash === $("#sha").textContent;
      result.classList.toggle("error", !match);
      result.textContent = file.name + (match
        ? " matches the v4.9.0 checksum."
        : " does not match the v4.9.0 archive. Do not run it.");
    } catch {
      result.classList.add("error");
      result.textContent = "Couldn’t read this file. Try the PowerShell check below.";
    } finally {
      $("#choose").disabled = false;
    }
  });
}

document.querySelectorAll("[data-copy]").forEach(button => {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      let copied = false;
      try { copied = document.execCommand("copy"); } catch { /* Manual copy below. */ }
      if (!copied) {
        $("#status").textContent = "Text selected. Use your device’s Copy command.";
        return;
      }
      selection.removeAllRanges();
    }
    $("#status").textContent = source.id === "sha" ? "Checksum copied." : "PowerShell command copied.";
  });
});
