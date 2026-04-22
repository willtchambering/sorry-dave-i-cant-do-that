# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
- `window.__claudeSorterDiag` diagnostic function (production hygiene)
- `innerHTML` usage in popup (replaced with DOM-built SVG nodes)

### Security
- Console logging now gated behind a debug flag (prevents project-name leakage)
- All runtime messages now validated for origin and type before being acted on

## [1.0.0] - 2026-04-16

### Added
- Initial release: auto-sort Claude.ai projects 0–9 then A–Z
- Popup UI with Active/Disabled status, toggle, and "Sort Now" button
