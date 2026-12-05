const notionType = (() => {
  const defaults = Object.freeze({ enabled: true, page: "SF Pro Display", code: "SF Mono", appleEmoji: true });
  const keys = Object.keys(defaults);
  const genericFonts = new Set(["system-ui", "sans-serif", "serif", "monospace"]);

  function fontValue(font) {
    if (typeof font !== "string" || !font || font.length > 200 || /[\u0000-\u001f\u007f]/.test(font)) {
      return "";
    }
    if (font === "Inter") return '"NotionTypeInter", "Inter", system-ui';
    if (font === "SF Pro Display") return '"NotionTypeSFProDisplay", "SF Pro Display", system-ui';
    if (font === "SF Mono") return '"SF Mono", ui-monospace';
    if (genericFonts.has(font)) return font;
    const escaped = font.replace(/["\\]/g, character => "\\" + character);
    return '"' + escaped + '"';
  }

  function watchPreferences(render) {
    let revision = 0;
    const current = { ...defaults };
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !keys.some(key => Object.hasOwn(changes, key))) return;
      revision += 1;
      for (const key of keys) {
        if (Object.hasOwn(changes, key)) current[key] = changes[key].newValue ?? defaults[key];
      }
      render(current);
    });
    return (async () => {
      // A write arriving during the first read should never be overwritten by that read.
      for (;;) {
        const beforeRead = revision;
        const saved = await chrome.storage.local.get(defaults);
        if (revision === beforeRead) {
          Object.assign(current, saved);
          render(current);
          return;
        }
      }
    })();
  }

  function isNotionUrl(value) {
    let url;
    try {
      url = new URL(value);
    } catch {
      return false;
    }
    if (url.protocol !== "https:") return false;
    return chrome.runtime.getManifest().content_scripts[0].matches.some(pattern => {
      const matchHost = pattern.slice("https://".length, -2);
      if (!matchHost.startsWith("*.")) return url.hostname === matchHost;
      const suffix = matchHost.slice(2);
      return url.hostname === suffix || url.hostname.endsWith("." + suffix);
    });
  }

  return { defaults, keys, fontValue, watchPreferences, isNotionUrl };
})();
