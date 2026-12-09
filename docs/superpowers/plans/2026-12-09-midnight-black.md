# Midnight Black Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the extension popup the approved Midnight Black appearance while preserving font, emoji, storage and reset behavior.

**Architecture:** Style the existing native controls with semantic tokens in `popup.css`. Group the existing controls in `popup.html` and keep their IDs, scripts and events. Add dependency-free characterization and presentation tests outside the runtime code.

**Tech Stack:** Manifest V3, HTML, CSS, vanilla JavaScript, Node.js 22+ built-in test runner, Chrome and Brave.

**Spec:** [Midnight Black design specification](../specs/2026-12-09-midnight-black-design.md).

## Global Constraints

- Extension popup only. Fixed dark appearance with a `#000000` background and bundled `NotionTypeInter`. Selected font and emoji previews keep their own families.
- 384px width, 16px outer padding and section spacing, 8px component spacing, 36px selects, 6px component radius, 1px borders and 34px × 20px switches.
- 4.5:1 enabled text contrast, 3:1 essential controls and state indicators, 2px solid white keyboard outline at a 3px offset.
- Keep `enabled`, `page`, `code`, `appleEmoji` in `chrome.storage.local` and restore `true`, `"SF Pro Display"`, `"SF Mono"`, `true` on reset.
- Keep existing dependencies, permissions, Notion content behavior and loaders. Scope product changes to `popup.css`, `popup.html` and strictly necessary popup compatibility in `popup.js`. No version bump, release or theme setting.

## Review Focus

1. A previously saved font from another system stays selected and visibly marked unavailable (Task 1).
2. A delayed Apple emoji load cannot override a newer system emoji choice (Task 1).
3. A failed write restores the last saved UI and re-enables controls (Task 1).
4. Reset preserves unrelated data and remains effective after reopening (Task 1).
5. Windows forced-colors preserves switch state and an unobscured focus indication (Task 3).

## File map

| File | Responsibility |
| --- | --- |
| `tests/popup-behavior.test.cjs` | Exercise actual preferences and popup scripts with a fake Chrome environment. |
| `tests/popup-design.test.cjs` | Check the markup contract, exact CSS declarations and palette contrast. |
| `popup.html` | Popup hierarchy, native controls and accessible label relationships. |
| `popup.css` | Tokens, compact layout, component states and focus styling. |
| `popup.js` | Existing behavior and any necessary popup-only compatibility established by a failing regression. |

## Task 1 — Lock down the existing behavior first

**Files:** Create `tests/popup-behavior.test.cjs`. Read `popup.html`, `popup.js` and `preferences.js`.  
**Interfaces:** Keep `notionType.watchPreferences(render)`, `notionTypeTextFonts.load(name)`, `notionTypeEmoji.load(mode)` and existing Chrome APIs. Run `preferences.js` then `popup.js` in a fresh `node:vm` context for each popup. Use a shared fake storage map for reopen. Fake elements support options, style, disabled, checked, value, textContent, hidden and registered handlers. Fake storage emits `onChanged` with the `local` area and supplies defaults on `get(defaults)`. Use manually resolved promises for timing tests. Drive registered callbacks and drain their promises before asserting.

- [ ] Write baseline tests using `node:test` and `node:assert/strict`. Use the existing # IDs in the fixture. Assert the following outcomes in the named cases.

| Test | Concrete assertions |
| --- | --- |
| `restores defaults and keeps each font independent` | `assert.deepEqual(values(), [true, "SF Pro Display", "SF Mono", true])`. Choose page `"Inter"` and code `"monospace"`. Assert page preview starts with `"NotionTypeInter"` and code preview equals `"monospace"`. Choose page `""` and assert empty page preview override, label `"Notion Default"` and code remains `"monospace"`. |
| `offers installed fonts and retains an unavailable saved font` | Provide installed `{fontId:"Fixture Sans", displayName:"Fixture Sans"}` and stored page `"Missing Face"`. Assert the installed option is in `"Installed fonts"`, page value is `"Missing Face"`, selected label is `"Missing Face (unavailable)"` and page preview family is the quoted `"Missing Face"`. |
| `master switch suppresses previews without clearing preferences` | Turn `#enabled` off and assert all three inline preview font families are empty, while existing page, code and Apple preference values remain. Turn it on and assert the same selected values and preview modes return. |
| `handles missing Apple font and prevents stale preview updates` | Reject Apple load and assert `#emoji-status.hidden === false` with `"Prepare the Apple font, then reload the extension."`. In a fresh fixture start Apple load, switch off, resolve Windows as `"NotionTypeWindowsEmoji"`, then resolve Apple as `"NotionTypeAppleEmoji"`. Assert the final preview family is `"NotionTypeWindowsEmoji"` and status is hidden. |
| `persists local settings and resets only owned keys` | Start with `{ unrelated: 42 }`, drive controls to false / `"Inter"` / `"monospace"` / false and assert those four stored values in a reopened popup. Click Reset and assert `assert.deepEqual(storageSnapshot(), { unrelated: 42 })`; assert the four default UI values both immediately and after reopening. Assert `#feedback.textContent === "Settings saved."` after the write. |
| `restores last saved state after write rejection` | Seed page `"Inter"`, reject a page change to `"serif"` and assert `#page.value === "Inter"`, storage still has `"Inter"`, feedback is `"Couldn't save. Try again."` and every control is enabled after settlement. |

  In this table, `values()` returns `[#enabled.checked, #page.value, #code.value, #apple-emoji.checked]`; `storageSnapshot()` returns a plain copy of the fake local store.
- [ ] Run `node --test tests/popup-behavior.test.cjs` on the baseline. Expect all tests green because these are characterization tests. Temporarily neutralize the Reset click callback in the VM fixture and rerun to see the reset test fail on retained settings. Restore the fixture and rerun to green before committing.
- [ ] Commit with `git add tests/popup-behavior.test.cjs` then `git commit -m "test: characterize popup preferences and previews"`.

## Task 2 — Apply palette, typography and layout

**Files:** Create `tests/popup-design.test.cjs`. Modify `popup.html` and `popup.css`.  
**Interfaces:** Keep every ID in the spec and preserve defer order `preferences.js` → `text-fonts.js` → `emoji.js` → `popup.js`. Use `#typography-heading` and `#emoji-heading` as the new section heading IDs. Keep `#page-label`, `#code-label` and `#emoji-title` as labels with their existing `for` targets.

- [ ] Write `declares the approved palette and layout` with assertions equivalent to the following. Read CSS with `node:fs`. A local `declaration(selector, property)` test helper returns the trimmed value from the exact selector in the source. Normalize HEX case only.

  ```js
  assert.deepEqual(
    ["background", "surface", "hover", "active", "border", "interactive-border",
      "text", "muted", "disabled-text", "accent"].map(
      name => declaration(":root", "--" + name).toUpperCase()),
    ["#000000", "#111111", "#1C1C1C", "#262626", "#292929", "#666666",
      "#F5F5F5", "#999999", "#666666", "#FFFFFF"]
  );
  assert.equal(declaration(":root", "color-scheme"), "dark");
  assert.match(declaration(":root", "font-family"), /^NotionTypeInter, Inter, system-ui/);
  assert.equal(declaration("body", "width"), "384px");
  assert.equal(declaration("main", "padding"), "16px");
  assert.equal(declaration("main", "gap"), "16px");
  assert.equal(declaration("section", "gap"), "8px");
  assert.equal(declaration("select", "min-height"), "36px");
  assert.equal(declaration(".toggle input", "width"), "34px");
  assert.equal(declaration(".toggle input", "height"), "20px");
  ```

  Assert font sizes/weights for selectors `h1` 18px/600, `h2` 11px/500, `section label` 13px/500, `select` 13px/400, `#connection` 12px/400 and `footer` 11px/400. Add `keeps native controls and associated labels`: assert each spec ID appears once, the new headings are `h2` with text Typography and Emoji, the three `for` targets remain `page`, `code` and `apple-emoji`, and the five control IDs retain their native element types in the stated tab order.
- [ ] Run `node --test tests/popup-design.test.cjs`. Expect missing palette declarations and section headings on baseline.
- [ ] Implement the approved palette and layout. Use a grid for main and section spacing, 6px radius and 1px borders on cards and controls. Preserve connection/stored status copy and native control semantics. Use the approved page/code and emoji preview samples from the spec. Keep previews free to wrap and preserve their dynamic font assignments. Preserve `aria-hidden="true"` on the decorative emoji sample and switch thumbs, and `role="status"` on `#connection`, `#emoji-status` and `#feedback`.
- [ ] Run `node --test tests/popup-behavior.test.cjs tests/popup-design.test.cjs`. Expect zero failures.
- [ ] Commit with `git add popup.html popup.css tests/popup-design.test.cjs` then `git commit -m "feat: apply Midnight Black popup layout and palette"`.

## Task 3 — Implement interactive states and accessible focus

**Files:** Modify `popup.css` and `tests/popup-design.test.cjs`.  
**Interfaces:** Style `:is(select, button, .toggle input)` with native disabled and checked states. Use Task 2 tokens.

- [ ] Add `uses accessible control and focus colors`. For `:is(select, button, .toggle input):focus-visible` assert outline `2px solid var(--accent)` and offset `3px`. Check enabled hover/active rules use the respective fill and accent border. Check a `@media (forced-colors: active)` branch supplies system `Highlight` focus and a visible switch track/thumb. Use WCAG relative luminance with sRGB linearization and assert `contrast(a, b) >= min` for primary and secondary against background, surface, hover and active (4.5), interactive border against background and surface (3), and accent against all four fills (3).
- [ ] Run `node --test tests/popup-design.test.cjs`. Expect focus/forced-colors assertions to fail before the state styling is complete.
- [ ] Implement the state styles. Use `#666666` for default control boundaries and white on hover/active. Disabled controls use the disabled token without active affordances. Use a 14px thumb with 3px inset from the left when off and 3px from the right when on. Make its motion depend on `:checked` and use a white thumb in both enabled states. Keep focus outlines clear of clipping. In forced colors use system colors for track, thumb and focus and keep thumb position as the state cue.
- [ ] Run `node --test tests/popup-behavior.test.cjs tests/popup-design.test.cjs`. Expect zero failures.
- [ ] Commit with `git add popup.css tests/popup-design.test.cjs` then `git commit -m "feat: style accessible Midnight Black control states"`.

## Task 4 — Verify unpacked in Chrome and Brave

**Files:** Read `README.md`, `manifest.json` and the popup. Record browser versions, OS, pass/fail and any missing local font fixture in the implementation review.  
**Interfaces:** Use the toolbar popup from the unpacked manifest, an ordinary non-Notion tab and a test Notion page with text, a code block and emoji. Prepare Apple emoji only with the existing README workflow and an authorized local font.

- [ ] Load unpacked via `chrome://extensions` and `brave://extensions` in disposable profiles. Refresh the Notion tab. Confirm the popup opens on both a Notion tab and a non-Notion tab. Check connected host, non-Notion prompt and the refresh/site-access message with the content-script connection unavailable.
- [ ] Inspect popup computed styles for the spec dimensions, tokens, type sizes and states. Confirm bundled Inter loaded for interface text and selected families remain on previews. At 100% and 200% zoom check for wrapping, clipping and reachable Reset. Switch OS appearance and confirm the popup retains the fixed dark palette.
- [ ] Tab through master → Page → Code → Apple → Reset and reverse with Shift+Tab. Verify visible unclipped focus, keyboard selection and both switch states via Space. Activate Reset via Enter and Space on separate passes. Check names and statuses in the accessibility tree. Repeat focus and switch-state checks in Windows forced-colors.
- [ ] Choose Inter for page and monospace for code, check independent preview and Notion rendering, then choose Notion Default for one field. Turn the master switch off and back on. Verify saved selections reappear and live editor overrides follow the existing behavior.
- [ ] Switch Apple Emoji off and back on. Check the popup and Notion page with the prepared font. In a profile without it, verify the existing guidance and usable system fallback. Record prepared-font verification as pending if the local fixture is unavailable.
- [ ] Close and reopen the popup, then reload the extension and refresh Notion. Verify settings persist. Seed unrelated local data in the extension inspector and reset. Verify the four preference keys are removed, the unrelated entry survives, defaults render, and reopening yields the same state.
- [ ] Run `node --test tests/popup-behavior.test.cjs tests/popup-design.test.cjs`, `git diff --check` and `git diff --name-only docs/midnight-black...HEAD`. Expect zero failures, no whitespace errors and only the planned popup/test files on a feature branch based on the reviewed documentation. Record smoke results and any remaining gaps for review before considering implementation complete. Keep all verification local.
