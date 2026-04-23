# Sorry Dave I Can't Do That

Claude.ai's Project page won't sort alphabetically.

"Sorry Dave I Can't Do That" is a browser extension that sorts your [Claude.ai](https://claude.ai/projects) projects alphabetically (0–9, then A–Z) — with optional reverse sort and auto-sort.

Supports Firefox, Chrome, and Edge (Manifest V3).


## Features
- **Sort 0–9 then A–Z** — digit-prefixed projects first, then alphabetical
- **Reverse sort (Z → A)** — one-click flip
- **Auto-sort** — automatically sort when the projects page loads
- **Settings page** — with Debug Mode toggle and support link
- **Zero tracking** — no analytics, no network requests, no external dependencies


## Installation
### From Release (recommended)
1. Download the latest `.zip` from the [Releases page](https://github.com/willtchambering/sorry-dave-i-cant-do-that/releases)
2. Extract it to a folder you'll keep around
3. Follow the unpacked-install steps below for your browser

### From source (development)
Clone this repo and use the `src/` directory directly — that's what ships.

### Firefox
1. Go to `about:debugging` → **This Firefox**
2. Click **Load Temporary Add-on…**
3. Select `src/manifest.json`

### Chrome / Edge
1. Go to `chrome://extensions` (or `edge://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `src/` folder


## Usage
1. Visit [claude.ai/projects](https://claude.ai/projects)
2. Click the extension icon in your toolbar
3. Use **A → Z** or **Z → A** to sort once, or toggle **Auto-sort** to sort on every page load
4. Click the ⚙ gear icon to access Settings


## Privacy
See [PRIVACY.md](PRIVACY.md). In short: this extension collects no data, makes no network requests, and only runs on `claude.ai`.


## License
MIT — see [LICENSE](LICENSE).


## Author
Vibe coded with a bit of rigor by **William G. Totman II**.

Source: [github.com/willtchambering](https://github.com/willtchambering/)


## Support
If you find this extension useful, you can [Keep Me Connected to Coffee™ ☕](https://buymeacoffee.com/willtchambering) — it helps keep me safe from Dave, whoever he is.

<a href="https://www.buymeacoffee.com/WilltChambering"><img src="https://img.buymeacoffee.com/button-api/?text=Keep me connected to coffee.&emoji=🏮&slug=WilltChambering&button_colour=000000&font_colour=FFFFFF&font_family=Inter&outline_colour=FFFFFF&coffee_colour=000000" /></a>
