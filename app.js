"use strict";

(function () {
  function initTabs() {
    const tabContainers = document.querySelectorAll("[data-tabs]");

    tabContainers.forEach((container) => {
      const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
      const panels = Array.from(container.querySelectorAll('[role="tabpanel"]'));

      if (tabs.length === 0 || panels.length === 0) {
        return;
      }

      function activateTab(nextTab, shouldFocus) {
        const targetId = nextTab.getAttribute("aria-controls");

        tabs.forEach((tab) => {
          const isSelected = tab === nextTab;
          tab.setAttribute("aria-selected", String(isSelected));
          tab.setAttribute("tabindex", isSelected ? "0" : "-1");
        });

        panels.forEach((panel) => {
          panel.hidden = panel.id !== targetId;
        });

        if (shouldFocus) {
          nextTab.focus();
        }
      }

      tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => {
          activateTab(tab, false);
        });

        tab.addEventListener("keydown", (event) => {
          let nextIndex = null;

          switch (event.key) {
            case "ArrowRight":
            case "ArrowDown":
              nextIndex = (index + 1) % tabs.length;
              break;
            case "ArrowLeft":
            case "ArrowUp":
              nextIndex = (index - 1 + tabs.length) % tabs.length;
              break;
            case "Home":
              nextIndex = 0;
              break;
            case "End":
              nextIndex = tabs.length - 1;
              break;
            default:
              return;
          }

          event.preventDefault();
          activateTab(tabs[nextIndex], true);
        });
      });
    });
  }

  function fallbackCopyText(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();

    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }

    document.body.removeChild(textarea);
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_err) {
        return fallbackCopyText(text);
      }
    }
    return fallbackCopyText(text);
  }

  function initCopyButtons() {
    const statusRegion = document.getElementById("copy-status");
    const buttons = document.querySelectorAll("[data-copy-target]");

    buttons.forEach((button) => {
      const defaultLabel = button.textContent.trim();
      let resetTimer = null;

      button.addEventListener("click", async () => {
        const targetId = button.getAttribute("data-copy-target");
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (!targetEl) {
          return;
        }

        const text = targetEl.textContent.trim();
        if (!text) {
          return;
        }

        const copied = await copyText(text);
        if (!copied) {
          return;
        }

        button.textContent = "Copied";
        button.classList.add("is-copied");

        if (statusRegion) {
          statusRegion.textContent = "Copied to clipboard.";
        }

        if (resetTimer !== null) {
          window.clearTimeout(resetTimer);
        }

        resetTimer = window.setTimeout(() => {
          button.textContent = defaultLabel;
          button.classList.remove("is-copied");
          resetTimer = null;
        }, 2000);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    initCopyButtons();
  });
})();
