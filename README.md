# Claude Projects Sorter

A browser extension that sorts your [Claude.ai](https://claude.ai/projects) projects alphabetically (0–9, then A–Z) — with optional reverse sort and auto-sort.

Supports Firefox, Chrome, and Edge (Manifest V3).

## Features

- **Sort 0–9 then A–Z** — digit-prefixed projects first, then alphabetical
- **Reverse sort (Z → A)** — one-click flip
- **Auto-sort** — automatically sort when the projects page loads
- **Settings page** — choose your default behaviour
- **Debug mode** — verbose console logging when troubleshooting
- **Zero tracking** — no analytics, no network requests, no external dependencies

## Installation

### Firefox (temporary — for development)

1. Clone or download this repo
2. Go to `about:debugging` → **This Firefox**
3. Click **Load Temporary Add-on…**
4. Select `manifest.json`

### Chrome / Edge (unpacked)

1. Clone or download this repo
2. Go to `chrome://extensions` (or `edge://extensions`)
3. Enable **Developer mode**
4. Click **Load unpacked** and select the project folder

## Usage

1. Visit [claude.ai/projects](https://claude.ai/projects)
2. Click the extension icon in your toolbar
3. Use **A → Z** or **Z → A** to sort once, or toggle **Auto-sort** to sort on every page load
4. Click the ⚙ gear icon to access Settings

## Development

The project is plain HTML/CSS/JS — no build step, no dependencies.

```
claude-projects-sorter/
├── manifest.json         # Manifest V3
├── content/sorter.js     # Runs on claude.ai — finds and sorts project cards
├── popup/                # Toolbar popup UI
├── settings/             # Settings page
└── icons/                # Extension icons
```

## Privacy

This extension:

- **Does not** collect or transmit any data
- **Does not** use analytics, telemetry, or tracking
- **Only** runs on `https://claude.ai/*`
- **Only** stores user preferences locally (sort state, debug mode)

## License

MIT — see [LICENSE](LICENSE).

## Author

Built by **William Totman II**.

Source: [github.com/willtchambering](https://github.com/willtchambering/)

## Support

If you find this extension useful, you can [buy me a coffee ☕](https://buymeacoffee.com/willtchambering) — it helps keep the updates flowing.
