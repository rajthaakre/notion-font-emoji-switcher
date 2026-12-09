# Midnight Black Design Specification

**Project** — Notion Font & Emoji Switcher  
**Approved** — December 9, 2026, in [Solve Notion Problems Individually](chatgpt-conversation://6b17e88b-f850-83ec-af57-c7d04c9a67d1)  
**Source baseline** — `main` at `b1b11308d8d967356a06a12e850646940dda40e1`  
**Scope** — Extension popup only

## Approved design

Give the Chrome and Brave popup a fixed, pure-black appearance with compact grayscale controls and Inter typography. Use semantic CSS custom properties in the existing HTML, CSS and vanilla JavaScript. The popup starts with the extension title, master switch and connection status. Typography groups Page Font and Code Font with independent live previews. Emoji contains the Apple Emoji switch, preview and availability status. The footer contains storage feedback and Reset.

The approved concept showed “Connected to Notion”, “Settings saved locally”, SF Pro Display, SF Mono, “The quick brown fox jumps over the lazy dog.”, `print("Hello World")` and 😄 ✨ 👍🏼 🚀. The font selections illustrate defaults. Preserve the existing dynamic connection, storage and emoji-availability copy. The master switch remains visible even though it was absent from the illustrative layout.

| Color role | CSS custom property | Value |
| --- | --- | --- |
| Background | `--background` | `#000000` |
| Surface | `--surface` | `#111111` |
| Hover | `--hover` | `#1C1C1C` |
| Active | `--active` | `#262626` |
| Decorative border | `--border` | `#292929` |
| Interactive border | `--interactive-border` | `#666666` |
| Primary text | `--text` | `#F5F5F5` |
| Secondary text | `--muted` | `#999999` |
| Disabled text | `--disabled-text` | `#666666` |
| Accent | `--accent` | `#FFFFFF` |

| Element | Size | Weight |
| --- | --- | --- |
| Extension title | 18px | 600 |
| Section heading | 11px | 500 |
| Field label | 13px | 500 |
| Input and dropdown | 13px | 400 |
| Description | 12px | 400 |
| Footer | 11px | 400 |

| Measurement | Value |
| --- | --- |
| Popup width | 384px |
| Outer padding | 16px |
| Section spacing | 16px |
| Component spacing | 8px |
| Dropdown height | 36px |
| Component radius | 6px |
| Border thickness | 1px |
| Switch width × height | 34px × 20px |

## Source integration and acceptance

These details apply the approved design to the checked-in popup and make the accessibility and behavior requirements verifiable.

| Popup contract | Existing IDs |
| --- | --- |
| Master switch and connection live status | `enabled`, `connection` |
| Page select, label and preview | `page`, `page-label`, `page-sample` |
| Code select, label and preview | `code`, `code-label`, `code-sample` |
| Apple switch, label, preview and status | `apple-emoji`, `emoji-title`, `emoji-sample`, `emoji-status` |
| Storage feedback and reset | `feedback`, `reset` |

- Use the bundled `NotionTypeInter` face through the existing loader and its Inter/system fallback stack. CSS requests the approved 500 and 600 weights with the currently bundled faces. Font and emoji previews retain their own families.
- Use real selects, checkbox switches and a button. Tab order is master switch → Page Font → Code Font → Apple Emoji → Reset, reversed by Shift+Tab. Space toggles switches, native select keys work, and Enter or Space activates Reset. Keep existing names, label associations, checked states, live status roles and decorative emoji sample semantics.
- Enabled text meets 4.5:1 contrast. Essential control boundaries and state indicators meet 3:1 against adjacent colors. Reserve `#292929` for decoration. Use `#666666` for base control boundaries on black or surface and the white accent where a boundary meets the lighter hover/active fill. A 2px solid white outline at a 3px offset marks keyboard focus on all five controls. Focus stays visible and unobscured, including in Windows forced-colors. Switches communicate state by thumb position and native checked semantics.
- Preserve default, installed and unavailable font selections, independent previews, the master on/off behavior, Apple/system emoji modes and missing-font guidance. Keep `chrome.storage.local` keys `enabled`, `page`, `code` and `appleEmoji`, including saved values from older installs. Reset removes those four keys and restores `true`, `"SF Pro Display"`, `"SF Mono"` and `true` respectively. Preserve unrelated local data and existing save feedback.
- Product edits target `popup.css` and `popup.html`, with `popup.js` limited to popup compatibility if required. Manifest, preferences, page/content scripts, Notion styles and font/emoji loaders stay untouched. No new dependencies, permissions, workspace appearance changes, theme preferences, custom colors, version changes or release.
