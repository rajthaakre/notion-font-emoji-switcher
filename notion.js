(() => {
  const canvases = ".notion-page-content, .notion-page-view-header";
  let emojiMode;
  let emojiFamily;
  let scanFrame;
  let canvasObserver;

  function scanCanvases() {
    scanFrame = undefined;
    for (const canvas of document.querySelectorAll(canvases)) {
      // The stylesheet deliberately leaves canvas containers outside its font override.
      const nativeFont = getComputedStyle(canvas).fontFamily;
      if (canvas.style.getPropertyValue("--notion-type-native-page") !== nativeFont) {
        canvas.style.setProperty("--notion-type-native-page", nativeFont);
      }
    }
  }

  function canvasChanged(record) {
    if (record.type === "attributes") return record.target.matches(canvases + ", .notion-frame");
    return [...record.addedNodes, ...record.removedNodes].some(node =>
      node.nodeType === 1 && (node.matches(canvases) || node.querySelector(canvases)));
  }

  function applyEmojiFamily(family) {
    const root = document.documentElement;
    if (family) {
      if (!canvasObserver) {
        scanCanvases();
        canvasObserver = new MutationObserver(records => {
          if (scanFrame === undefined && records.some(canvasChanged)) {
            scanFrame = requestAnimationFrame(scanCanvases);
          }
        });
        canvasObserver.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      }
      root.style.setProperty("--notion-type-emoji", family + ",");
    } else {
      canvasObserver?.disconnect();
      canvasObserver = undefined;
      if (scanFrame !== undefined) cancelAnimationFrame(scanFrame);
      scanFrame = undefined;
      root.style.removeProperty("--notion-type-emoji");
    }
    root.toggleAttribute("data-notion-type-emoji", Boolean(family));
  }

  function updateEmoji(settings) {
    const mode = settings.enabled === false ? "" : settings.appleEmoji === true ? "apple" : "windows";
    if (mode === emojiMode) return;
    emojiMode = mode;
    emojiFamily = undefined;
    notionTypeEmojiImages.stop();
    applyEmojiFamily();
    if (!mode) return;
    notionTypeEmoji.load(mode).then(family => {
      if (emojiMode !== mode || emojiFamily === family) return;
      emojiFamily = family;
      applyEmojiFamily(family);
      if (mode === "apple") notionTypeEmojiImages.start(family);
    }).catch(() => {
      // The browser supplies fallback emoji if the local font files were not prepared.
    });
  }

  function applyPreferences(settings) {
    const root = document.documentElement;
    for (const kind of ["page", "code"]) {
      const font = settings.enabled !== false ? notionType.fontValue(settings[kind]) : "";
      const property = "--notion-type-" + kind;
      const attribute = "data-notion-type-" + kind;
      if (font) {
        notionTypeTextFonts.load(settings[kind]);
        root.style.setProperty(property, font);
      } else {
        root.style.removeProperty(property);
      }
      root.toggleAttribute(attribute, Boolean(font));
    }
    notionTypePageWidth.updateDefault(settings);
    updateEmoji(settings);
  }

  const ready = notionType.watchPreferences(applyPreferences);
  ready.catch(error => console.warn("Notion Type could not read preferences.", error));
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (message?.type === "notion-type:ping") {
      ready.then(() => reply(true), () => reply(false));
      return true;
    }
    if (message?.type === "notion-type:width") {
      reply({ id: notionTypePageWidth.pageId(), value: notionTypePageWidth.nativeState() });
    }
    if (message?.type === "notion-type:set-width" && typeof message.value === "boolean") {
      notionTypePageWidth.setCurrent(message.value, message.id).then(reply, () => reply(null));
      return true;
    }
  });
})();
