# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [1.5.1] - 2026-04-17

### Changed
- Project name - from "Claude Project Sorter" to "Sorry Dave I Can't Do That"
- `author` field updated to "William G. Totman II"


## [1.5.1] - 2026-04-17

### Added
- 128×128 icon (`icons/icon128.png`) — required by Chrome Web Store and used by Chrome/Edge extension listings.
- Repository restructured: all extension source now lives under `src/`, with repo-level docs (`README.md`, `CHANGELOG.md`, `LICENSE`, `PRIVACY.md`) at the root.
- `build.sh` script to produce a release-ready zip from `src/`.
- `PRIVACY.md` — formal privacy policy (required by Chrome Web Store).
- `.gitignore` for common build artifacts and OS junk.


## [1.5.0] - 2026-04-17

### Added
- **Support section** in Settings with a "Buy me a coffee" button linking to [buymeacoffee.com/willtchambering](https://buymeacoffee.com/willtchambering).
- Support link also added to README.


## [1.4.1] - 2026-04-17

### Changed
- Popup status messages reworded for clarity and parallel phrasing:
  - "Active on this page" → **"Auto-Sort On"**
  - "Auto-sort disabled" → **"Auto-Sort Off"**
- Popup footer is now context-aware:
  - Auto-sort on → "Sorting on claude.ai/projects"
  - Auto-sort off → "Manual sort available"
- Popup's `/projects` path check tightened — now uses `URL.pathname` with `startsWith` instead of substring `includes`, so it won't be fooled by URLs with `/projects` elsewhere in the string (e.g. query params).

### Removed
- Dead `.status-bar.inactive` CSS class (never applied in JS).


## [1.4.0] - 2026-04-17

### Changed — Robustness pass
- **Content script path-gated**: returns immediately on non-`/projects` pages. No observer, no storage reads, no logging. Zero CPU cost off the projects page.
- **Observer scope narrowed**: now observes `<main>` instead of the entire `<body>`, reducing irrelevant mutation callbacks by roughly an order of magnitude.
- **Retry-until-found**: replaced the triple `setTimeout(800/2000/4000)` hack with a proper backoff loop (200ms, 400ms, 800ms, 1200ms, 2000ms; stops as soon as cards are found, gives up after ~4.6s).
- Popup distinguishes "not on claude.ai" from "not on projects page" for clearer messaging.

### Known Limitation
- Because the content script returns early on non-`/projects` pages and Claude.ai is a React SPA, **navigating to `/projects` via in-app navigation (without a page reload) will not engage auto-sort until the page is reloaded**. Opening `/projects` directly, or reloading once there, works as expected.


## [1.3.2] - 2026-04-17

### Changed
- Manual sort buttons (A → Z, Z → A) are now disabled/grayed out while Auto-sort is on, since auto-sort would undo any manual re-sort anyway. Tooltip explains why they're disabled.


## [1.3.1] - 2026-04-17

### Fixed
- Debug badge on Settings page was always visible because a CSS `display: inline-block` rule overrode the `[hidden]` attribute. Added explicit `[hidden]` specificity override.

### Added
- Debug badge also appears in the popup header when Debug Mode is on (mirrors Settings badge).


## [1.3.0] - 2026-04-17

### Added
- **Debug Mode** toggle in Settings (new "Developer" section)
  - Gates all verbose console logging in popup and content script
  - Changes take effect immediately — no page reload required
  - Additional log points for observer mutations, navigation events, and message handling
- Orange **DEBUG** badge appears next to the Settings title when debug mode is on
- `host_permissions: https://claude.ai/*` in manifest (enables settings page to broadcast debug state to open claude.ai tabs)
### Changed
- All existing console logging now gated by Debug Mode (was previously always-on)
- Popup logging also gated by Debug Mode


## [1.2.1] - 2026-04-17

### Removed
- "Auto-sort by default" option from Settings page (did not function as intended)
- Associated `defaultAutoSort` storage key (cleaned up automatically on next load)


## [1.2.0] - 2026-04-16

### Added
- Settings page with author attribution, source code link, and copyright notice
- "Auto-sort by default" preference in Settings
- Reverse sort button (Z → A) in popup
- Gear icon in popup header to access Settings
- MIT License, README, and CHANGELOG

### Changed
- Migrated from Manifest V2 to Manifest V3 (Chrome/Edge compatible)
- Auto-sort now defaults to **off** for new installs
- `author` field corrected to "William Totman II"
- Popup's Sort button relabelled "A → Z" for symmetry with new reverse button
- Message validation added to the content script bridge
- Cross-browser API shim added (supports Firefox, Chrome, Edge)

### Removed
- `window.__sorryDaveDiag` diagnostic function (production hygiene)
- `innerHTML` usage in popup (replaced with DOM-built SVG nodes)

### Security
- Console logging now gated behind a debug flag (prevents project-name leakage)
- All runtime messages now validated for origin and type before being acted on


## [1.0.0] - 2026-04-16

### Added
- Initial release: auto-sort Claude.ai projects 0–9 then A–Z
- Popup UI with Active/Disabled status, toggle, and "Sort Now" button
