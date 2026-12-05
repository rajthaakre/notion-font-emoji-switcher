const notionTypeEmoji = (() => {
  const faces = new Map();
  // Keep ASCII letters, digits and punctuation in the selected text font.
  const unicodeRange = [
    "U+00A9", "U+00AE", "U+200D", "U+203C", "U+2049", "U+20E3",
    "U+2122", "U+2139", "U+2194-21AA", "U+231A-23FA", "U+24C2",
    "U+25AA-27BF", "U+2934-2935", "U+2B05-2B55", "U+3030", "U+303D",
    "U+3297", "U+3299", "U+FE0E-FE0F", "U+1F000-1FAFF", "U+E0020-E007F"
  ].join(", ");

  function load(mode) {
    if (!faces.has(mode)) faces.set(mode, loadFont(mode));
    return faces.get(mode);
  }

  async function loadFont(mode) {
    const response = await fetch(chrome.runtime.getURL("fonts/" + mode + ".ttf"));
    if (!response.ok) throw new Error("Emoji font is unavailable");
    const family = "NotionType" + (mode === "apple" ? "AppleEmoji" : "WindowsEmoji");
    const face = new FontFace(family, await response.arrayBuffer(), { unicodeRange });
    await face.load();
    document.fonts.add(face);
    return family;
  }

  return { load };
})();
