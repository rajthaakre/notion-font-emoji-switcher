const enabled = document.querySelector("#enabled");
const appleEmoji = document.querySelector("#apple-emoji");
const emojiSample = document.querySelector("#emoji-sample");
const emojiStatus = document.querySelector("#emoji-status");
const reset = document.querySelector("#reset");
const feedback = document.querySelector("#feedback");
const connection = document.querySelector("#connection");
const fields = {
  page: document.querySelector("#page"),
  code: document.querySelector("#code")
};
const fontLabels = new Map([
  ["SF Pro Display", "SF Pro Display"],
  ["Inter", "Inter"],
  ["SF Mono", "SF Mono"],
  ["", "Notion Default"],
  ["system-ui", "System UI"],
  ["sans-serif", "System sans-serif"],
  ["serif", "System serif"],
  ["monospace", "System monospace"]
]);
let previewMode;

async function checkConnection() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!notionType.isNotionUrl(tab?.url)) {
    connection.textContent = "Open a Notion page to see your fonts.";
    return;
  }
  const connected = await chrome.tabs.sendMessage(tab.id, { type: "notion-type:ping" }).catch(() => false);
  connection.textContent = connected
    ? "Connected to " + new URL(tab.url).hostname
    : "Refresh this Notion tab or check the extension's site access.";
}

function render(settings) {
  enabled.checked = settings.enabled !== false;
  appleEmoji.checked = settings.appleEmoji === true;
  for (const [kind, select] of Object.entries(fields)) {
    const value = notionType.fontValue(settings[kind]) ? settings[kind] : "";
    // Keep a saved selection visible if its font is missing on this system.
    if (!Array.from(select.options).some(option => option.value === value)) {
      select.add(new Option(fontLabels.get(value) ?? value + " (unavailable)", value));
    }
    select.value = value;
    const sample = document.querySelector("#" + kind + "-sample");
    if (enabled.checked && value) notionTypeTextFonts.load(value);
    sample.style.fontFamily = enabled.checked ? notionType.fontValue(value) : "";
  }
  updateEmojiPreview(enabled.checked ? (appleEmoji.checked ? "apple" : "windows") : "");
}

function updateEmojiPreview(mode) {
  if (mode === previewMode) return;
  previewMode = mode;
  emojiSample.style.fontFamily = "";
  emojiStatus.hidden = true;
  if (!mode) return;
  notionTypeEmoji.load(mode).then(family => {
    if (previewMode === mode) emojiSample.style.fontFamily = family;
  }).catch(() => {
    if (previewMode === "apple" && mode === "apple") {
      emojiStatus.textContent = "Prepare the Apple font, then reload the extension.";
      emojiStatus.hidden = false;
    }
  });
}

function setControlsDisabled(disabled) {
  for (const control of [enabled, appleEmoji, reset, ...Object.values(fields)]) control.disabled = disabled;
}

async function save(write) {
  setControlsDisabled(true);
  try {
    await write();
    feedback.textContent = "Settings saved.";
  } catch {
    render(await chrome.storage.local.get(notionType.defaults).catch(() => notionType.defaults));
    feedback.textContent = "Couldn't save. Try again.";
  } finally {
    setControlsDisabled(false);
  }
}

async function initialize() {
  notionTypeTextFonts.load("Inter");
  let fonts = [];
  try {
    fonts = await chrome.fontSettings.getFontList();
  } catch {
    feedback.textContent = "Installed fonts couldn't be listed.";
  }
  if (fonts.length && !fonts.some(font => font.fontId === "SF Mono" || font.displayName === "SF Mono")) {
    fontLabels.set("SF Mono", "SF Mono (system fallback)");
  }
  const installed = new Map(fonts
    .filter(font => notionType.fontValue(font.fontId) && !fontLabels.has(font.fontId))
    .sort((first, second) => first.displayName.localeCompare(second.displayName))
    .map(font => [font.fontId, font.displayName]));

  for (const select of Object.values(fields)) {
    for (const [value, label] of fontLabels) select.add(new Option(label, value));
    if (installed.size) {
      const group = document.createElement("optgroup");
      group.label = "Installed fonts";
      for (const [value, label] of installed) group.append(new Option(label, value));
      select.append(group);
    }
  }
  await notionType.watchPreferences(render);
  setControlsDisabled(false);
}

enabled.addEventListener("change", () => save(() => chrome.storage.local.set({ enabled: enabled.checked })));
appleEmoji.addEventListener("change", () => save(() => chrome.storage.local.set({ appleEmoji: appleEmoji.checked })));
for (const [kind, select] of Object.entries(fields)) {
  select.addEventListener("change", () => save(() => chrome.storage.local.set({ [kind]: select.value })));
}
reset.addEventListener("click", () => save(() => chrome.storage.local.remove(notionType.keys)));
checkConnection().catch(() => { connection.textContent = "This tab couldn't be checked."; });
initialize().catch(() => { feedback.textContent = "Couldn't load settings. Reopen the popup to try again."; });
