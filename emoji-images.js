const notionTypeEmojiImages = (() => {
  const sprite = "img.notion-emoji";
  const textBlock = ":is([data-content-editable-leaf], [contenteditable='true'], h1, h2, h3, h4, h5, h6, p)";
  const standalone = 'img:not(.notion-emoji)[src*="notion-emojis.s3-us-west-2.amazonaws.com/prod/svg-twitter/"]';
  const selector = sprite + ", " + standalone;
  const emoji = /^(?:\p{RGI_Emoji}|\p{Extended_Pictographic})$/v;
  const glyphPixels = 96;
  const imagePixels = 112;
  const cache = new Map();
  let observer;
  let sheet;

  function rasterize(label, family) {
    if (cache.has(label)) return cache.get(label);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = imagePixels;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.font = glyphPixels + 'px "' + family + '", sans-serif';
    context.textAlign = "center";
    const glyph = context.measureText(label);
    const baseline = (imagePixels + glyph.actualBoundingBoxAscent - glyph.actualBoundingBoxDescent) / 2;
    context.fillText(label, imagePixels / 2, baseline);
    const pixels = context.getImageData(0, 0, imagePixels, imagePixels).data;
    let colored = false;
    let left = imagePixels;
    let top = imagePixels;
    let right = 0;
    let bottom = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3]) continue;
      const x = (i / 4) % imagePixels;
      const y = Math.floor(i / 4 / imagePixels);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
      if (pixels[i + 3] > 64 && (pixels[i] !== pixels[i + 1] || pixels[i + 1] !== pixels[i + 2])) {
        colored = true;
      }
    }
    // If the font only yields a monochrome fallback box, retain Notion's image.
    if (!colored) {
      cache.set(label, null);
      return null;
    }
    const width = right - left + 1;
    const height = bottom - top + 1;
    const tight = document.createElement("canvas");
    tight.width = width;
    tight.height = height;
    tight.getContext("2d").drawImage(canvas, left, top, width, height, 0, 0, width, height);
    const urls = { icon: canvas.toDataURL("image/png"), inline: tight.toDataURL("image/png") };
    cache.set(label, urls);
    return urls;
  }

  function start(family) {
    if (observer) return;
    sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    const rendered = new Set();

    function update(image) {
      const label = image.getAttribute("alt") ?? "";
      if (!emoji.test(label) || rendered.has(label)) return;
      rendered.add(label);
      const urls = rasterize(label, family);
      if (!urls) return;
      const match = "[alt=" + CSS.escape(label) + "]";
      const active = "html[data-notion-type-emoji] ";
      // Notion controls the nodes in its editable blocks. Style them without
      // adding attributes or inline styles that the editor can discard.
      sheet.insertRule(active + sprite + match + ' { background: url("' + urls.icon +
        '") center / contain no-repeat !important; }', sheet.cssRules.length);
      sheet.insertRule(active + textBlock + " " + sprite + match + ' { background-image: url("' +
        urls.inline + '") !important; }', sheet.cssRules.length);
      sheet.insertRule(active + standalone + match + ' { content: url("' + urls.icon +
        '") !important; object-fit: contain !important; }', sheet.cssRules.length);
    }

    observer = new MutationObserver(records => {
      const pending = new Set();
      for (const record of records) {
        if (record.type === "attributes" && record.target.matches(selector)) {
          pending.add(record.target);
        }
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches(selector)) pending.add(node);
          for (const image of node.querySelectorAll(selector)) pending.add(image);
        }
      }
      for (const image of pending) update(image);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["alt", "class", "src"]
    });
    for (const image of document.querySelectorAll(selector)) update(image);
  }

  function stop() {
    if (!observer) return;
    observer.disconnect();
    observer = undefined;
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(current => current !== sheet);
    sheet = undefined;
  }

  return { start, stop };
})();
