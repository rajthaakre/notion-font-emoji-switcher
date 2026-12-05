const notionTypeTextFonts = (() => {
  const pending = new Map();
  const fonts = {
    "Inter": {
      family: "NotionTypeInter",
      directory: "fonts/inter/Inter-",
      faces: [
        ["Regular", "400", "normal"],
        ["Italic", "400", "italic"],
        ["Bold", "700", "normal"],
        ["BoldItalic", "700", "italic"]
      ]
    },
    "SF Pro Display": {
      family: "NotionTypeSFProDisplay",
      directory: "fonts/sf-display/SF-Pro-Display-",
      faces: [
        ["Regular", "400", "normal"],
        ["RegularItalic", "400", "italic"],
        ["Semibold", "600", "normal"],
        ["Bold", "700", "normal"],
        ["BoldItalic", "700", "italic"]
      ]
    }
  };

  async function loadFace(font, [name, weight, style]) {
    const url = chrome.runtime.getURL(font.directory + name + ".otf");
    const response = await fetch(url);
    if (!response.ok) throw new Error("Font face is unavailable");
    const face = new FontFace(font.family, await response.arrayBuffer(), { weight, style });
    await face.load();
    document.fonts.add(face);
  }

  function load(name) {
    if (!Object.hasOwn(fonts, name)) return;
    const font = fonts[name];
    if (!pending.has(name)) pending.set(name, Promise.allSettled(font.faces.map(face => loadFace(font, face))));
    return pending.get(name);
  }

  return { load };
})();
