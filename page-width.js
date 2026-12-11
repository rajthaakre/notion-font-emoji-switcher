const notionTypePageWidth = (() => {
  const newPageButton = '[aria-label="New page"][aria-haspopup="dialog"]';
  const actionsButton = '.notion-topbar-more-button[aria-haspopup="dialog"]';
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  let autoEnabled = false;
  let pendingCreation;
  let changing = false;
  let checkedArrival = false;

  function sendCreation(type, id = pageId()) {
    return chrome.runtime.sendMessage({ type: "notion-type:creation-" + type, id }).catch(() => false);
  }

  function pageId() {
    return location.pathname.match(/([a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/?$/i)?.[1]
      .replaceAll("-", "").toLowerCase();
  }

  function pageLayout(id = pageId()) {
    if (!id) return null;
    const title = [...document.querySelectorAll("#main .notion-page-block[data-block-id]")].find(
      block => block.dataset.blockId.replaceAll("-", "").toLowerCase() === id
    );
    return title?.closest(".layout") ?? null;
  }

  function layoutState() {
    const layout = pageLayout();
    if (!layout || !document.querySelector(actionsButton) ||
        layout.matches(".layout-phone, .layout-side-peek, .layout-center-peek, .layout-center-peek-with-layout-panel")) {
      return null;
    }
    return layout.matches(".layout-wide, .layout-wide-right-margin-expanded");
  }

  function nativeState() {
    const layout = layoutState();
    return layout === null ? null : fullWidthInput()?.checked ?? layout;
  }

  function visibleItem(selector, name) {
    return [...document.querySelectorAll(selector)].find(
      item => item.getClientRects().length && item.textContent.trim() === name
    );
  }

  function fullWidthRow() {
    return visibleItem('[role="menuitem"]', "Full width");
  }

  function fullWidthInput(row = fullWidthRow()) {
    return row?.querySelector('input[type="checkbox"][role="switch"]');
  }

  async function waitFor(read, valid, timeout) {
    const expires = Date.now() + timeout;
    while (valid()) {
      const value = read();
      if (value) return value;
      if (Date.now() >= expires) break;
      await delay(50);
    }
    return null;
  }

  async function setNativeWidth(desired, id, allowed = () => true) {
    if (!id || id !== pageId() || nativeState() === null || changing) return null;
    if (nativeState() === desired) return desired;
    const actions = document.querySelector(actionsButton);
    const previousFocus = document.activeElement;
    const wasOpen = actions.getAttribute("aria-expanded") === "true";
    const valid = () => allowed() && pageId() === id && actions.isConnected;
    if (!valid()) return null;
    changing = true;
    try {
      if (!wasOpen) actions.click();
      let row = fullWidthRow();
      if (!row) {
        const appearance = await waitFor(
          () => visibleItem('[role="option"], [role="menuitem"]', "Appearance & layout"), valid, 1500
        );
        if (!appearance) return null;
        appearance.click();
        row = await waitFor(fullWidthRow, valid, 1500);
      }
      const input = fullWidthInput(row);
      if (!input || input.disabled || row.getAttribute("aria-disabled") === "true") return null;
      if (input.checked !== desired) row.click();
      const applied = await waitFor(() => layoutState() === desired && nativeState() === desired && { value: desired }, valid, 2000);
      return applied?.value ?? null;
    } finally {
      if (!wasOpen && actions.isConnected && pageId() === id && actions.getAttribute("aria-expanded") === "true") {
        actions.click();
      }
      if (!wasOpen && pageId() === id && previousFocus?.isConnected && previousFocus !== document.body) {
        previousFocus.focus({ preventScroll: true });
      }
      changing = false;
    }
  }

  async function applyToNewPage(sourceLayout) {
    const sourceId = pageId();
    const request = {};
    pendingCreation = request;
    void sendCreation("mark", sourceId);
    const allowed = () => autoEnabled && pendingCreation === request;
    try {
      const id = await waitFor(() => {
        const current = pageId();
        const layout = current !== sourceId && pageLayout(current);
        return layout && layout !== sourceLayout && nativeState() !== null ? current : null;
      }, allowed, 12000);
      if (id) {
        void sendCreation("clear");
        await setNativeWidth(true, id, allowed);
      }
    } finally {
      if (pendingCreation === request) pendingCreation = undefined;
    }
  }

  function cancelCreation() {
    if (!pendingCreation) return;
    pendingCreation = undefined;
    void sendCreation("clear");
  }

  function onUserAction(event) {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    // Only page-creation actions can start the default. Opening an existing
    // page or changing its native toggle never starts another attempt.
    const item = event.target.closest('[role="menuitem"]');
    const pageFromPicker = item?.textContent.trim() === "Page" &&
      document.querySelector(newPageButton + '[aria-expanded="true"]');
    const sidebarAdd = event.target.closest('[aria-label="Add a page"], [aria-label="Add a page inside"]');
    if (autoEnabled && (pageFromPicker || sidebarAdd)) {
      applyToNewPage(pageLayout()).catch(error => console.warn("Notion Type could not set Full width.", error));
    } else {
      cancelCreation();
    }
  }

  document.addEventListener("click", onUserAction, true);

  document.addEventListener("keydown", event => {
    if (event.isTrusted && event.key === "Escape") cancelCreation();
  }, true);

  function updateDefault(settings) {
    autoEnabled = settings.enabled !== false;
    if (!autoEnabled) cancelCreation();
    if (checkedArrival || !autoEnabled) return;
    checkedArrival = true;
    // A create action can open the editor in another tab or reload this tab.
    const id = pageId();
    if (!id) return;
    sendCreation("claim", id).then(async claimed => {
      if (!claimed) return;
      const allowed = () => autoEnabled && pageId() === id;
      if (await waitFor(() => nativeState() !== null, allowed, 10000)) {
        await setNativeWidth(true, id, allowed);
      }
    }).catch(error => console.warn("Notion Type could not set Full width.", error));
  }

  return { updateDefault, nativeState, setCurrent: (desired, id) => setNativeWidth(desired, id), pageId };
})();
