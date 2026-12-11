# Notion Font & Emoji Switcher

A browser extension that gives you independent control over page text, code, supported emoji, and page width in the Notion web app. This is my first extension project. I built it to learn how a browser extension can change a live editor without rewriting the page.

## Screenshot

![Notion page showing SF Pro Display for page text, SF Mono for code, and Apple emoji](notion-font-emoji-switcher.png)

## Features

- Choose separate fonts for page text and code blocks, or restore Notion's defaults.
- Apply font changes to titles, headings, and ordinary text.
- Preview font choices in the extension popup before continuing to edit.
- Switch to Apple-style emoji if you have prepared a compatible local font. Turning the switch off restores Notion's built-in emoji artwork.
- Use one **Full width** switch in the popup to change the current page’s setting in Notion.
- Save preferences in the browser and reset them from the popup.

## Install on Brave or Chrome

1. Download the repository as a ZIP and extract it, or clone the repository.
2. Open `brave://extensions` or `chrome://extensions`.
3. Turn on **Developer mode**, select **Load unpacked**, and choose the folder containing `manifest.json`.
4. Refresh your Notion tab. Open the extension popup to choose your fonts.

Inter is included and can be selected on any supported browser. The default page and code selections look for SF Pro Display and SF Mono on your system, with browser font fallbacks when those faces are unavailable.

## Full width

Open a Notion page and use **Full width** in the extension popup. The switch mirrors **Actions → Appearance & layout → Full width** in Notion. You can change the setting from either place.

With the extension enabled, new pages created through supported sidebar controls start with **Full width** on. If you turn it off for a page, that choice stays off when you reopen the page.

## Update an existing installation

Pull the latest changes if you cloned the repository. If you installed from a ZIP, extract the latest source over your existing extension folder. On `brave://extensions` or `chrome://extensions`, select **Reload** on the extension card, then refresh your Notion tab.

## Optional local emoji setup

If you have a compatible Windows Apple emoji font that you are authorized to use, prepare it locally from the extension folder.

```powershell
python prepare-emoji.py --apple "C:\path\to\AppleColorEmoji-Windows.ttf"
```

Then reload the extension and refresh Notion. The script places the prepared font in `fonts/apple.ttf`. The Git ignore rules keep locally prepared fonts out of the repository.

## How it works

- `manifest.json` limits the extension to supported Notion web domains.
- `popup.js` saves preferences through the browser's extension storage.
- `page-width.js` uses Notion’s page menu to read and change Full width. `page-creation.js` tracks supported page-creation actions so the default applies once.
- `notion.js` and `notion.css` apply the selected font families to Notion's editor.
- `emoji-images.js` handles Notion's built-in emoji images with a stylesheet. It preserves the editor's elements and their accessibility text.

## Credits

Built by [Raj Thakre](https://github.com/rajthaakre). Inter is provided by [The Inter Project Authors](https://github.com/rsms/inter) and ships with its [font license](fonts/inter/OFL.txt). The optional Apple emoji setup uses a compatible font format documented by [Samuel Ng’s apple-emoji-ttf project](https://github.com/samuelngs/apple-emoji-ttf).

An independent project for the Notion web app.
