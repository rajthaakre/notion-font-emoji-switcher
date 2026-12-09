# Appearance & Customization — Four Tabs and Custom Colors

**Status** — Proposed for review  
**Project** — Notion Font & Emoji Switcher  
**Design decision** — Ship a four-tab popup and working Colors tab together.

## Goal and scope

Let users replace existing Notion text and block background colors with their own palette in the web editor. Keep the existing extension name, font controls, emoji support, permissions and browser-local operation. Layout and Alignment have visible tabs with a plain explanation that controls will come in a later phase. Database property colors, new native palette slots, per-block and per-page color settings, shared Notion document changes, and store release belong outside this milestone.

## Approaches

- Colors-first with existing navigation would put palette replacement in users’ hands sooner and defer popup restructuring.
- Four tabs plus a working Colors tab is the chosen approach. It establishes navigation for the roadmap while delivering a usable first feature.
- Building all four tab features together would couple distinct Notion editor integrations and grow the first release substantially.

## Popup

Use the Midnight Black palette and accessible native inputs. Keep the extension’s current name. Tabs, in order, are Typography, Colors, Layout, Alignment. Open to Typography. Left and Right arrows, Home and End move focus and activate the destination tab. Only the selected tab is in the Tab sequence, and Tab moves to its panel controls. Inactive panels are hidden from the keyboard and accessibility tree. Keep existing font and emoji IDs, storage keys, and live feedback. The Typography master switch keeps its original scope.

Colors has a Light/Dark selector, Text/Background selector and a selector for the verified Notion color slots. Each selection exposes the currently saved override if present, one labeled HEX/RGB field, a sample, Apply and Restore color. Reset color palette clears all color overrides without touching typography. Invalid input stays in the field with an associated error and leaves the last saved override active. Switching slot, mode or kind loads that selection’s saved value. When the popup is closed, unapplied input is discarded.

Accept `#RGB`, `#RRGGBB` and comma-separated integer `rgb(r, g, b)` with channels 0–255. Normalize to uppercase `#RRGGBB`. Preview changes for valid input, and save only on Apply. Preview normal-text contrast against the paired preview color and warn below 4.5:1. Saving remains an explicit choice. Pair an edited text color with the native Default background and an edited background color with the native Default text. Use the verified palette for the selected theme.

## Preferences and runtime

Continue using `chrome.storage.local`. Preserve `enabled`, `page`, `code`, and `appleEmoji` as written. Store one key per override using `appearance.color.<mode>.<kind>.<slot>` with mode `light` or `dark`, kind `text` or `background`, and a verified stable slot identifier. Different slots can be saved independently from multiple popups. For the same key, the last completed storage operation wins. Restore a slot by removing its key. Reset the palette in one remove operation over the finite verified key set, including any currently absent keys. Missing or invalid entries have native behavior. On a failed save, report the failure and keep the prior persisted palette active.

Use the current manifest’s Notion origin coverage and storage permission. Give Colors its own content-script module. The module applies verified CSS rules inside the authenticated Notion editor, selects the palette matching the editor’s actual light or dark theme, and observes changes to storage and active theme. The popup reports storage success separately from whether the active tab is a supported editor. An unsupported or unverified editor gets native colors. Existing Notion blocks using a replaced slot will render with the override across supported pages in the browser profile. Newly rendered blocks pick up scoped stylesheet rules automatically. Leave uncolored content, database properties, menus, sidebar, code and equations alone. On reset remove the corresponding override so the native renderer supplies the color. Send no custom colors to Notion or a backend.

## Live verification before implementation details are finalized

Inspect a test Notion page containing every candidate native text and background slot in both themes. Record the actual slot identifiers, computed colors, theme signal, editor root and selector exclusions. Start from the native palette direction in the attachment and only expose slots verified in both themes. Use a test workspace or disposable page for this inspection. If the theme or slot is ambiguous, retain native colors. Lock the verified mapping in a fixture before writing the live rules.

## Acceptance checks

- Tab controls work with pointer, keyboard and a screen reader, with visible focus in Midnight Black. Layout and Alignment are reachable and have no editable settings yet.
- HEX and RGB normalize to the same color, invalid input causes no write, Apply updates an open Notion editor and the setting persists after popup close and page reload.
- Independent text and background overrides render in both themes. Toggling Notion’s theme applies only that theme’s map. Opening another supported editor or scrolling in newly loaded blocks picks up the override. Outside the editor and on excluded content, appearance stays native.
- Restore color clears the selected entry only. Reset color palette clears all color entries and leaves fonts and emoji intact. Typography reset preserves color preferences. Existing font previews, fallback fonts, emoji modes and save feedback pass regression tests.
- Verify the unpacked extension in Chrome and Brave on a test workspace. Include preexisting colored blocks, dynamically loaded content, missing or invalid saved color data, simultaneous edits to different slots from separate popups, and temporary storage failures.
