# Privacy Policy

**Extension:** Sorry Dave I Can't Do That
**Author:** William Totman II
**Last updated:** 2026-04-17

## Summary

This extension does not collect, transmit, sell, or share any personal data. There are no analytics, no telemetry, no tracking, and no external network requests.

## What the extension stores locally

The extension uses the browser's local `storage.local` API to save **only** the following preferences on your own machine:

- `sortEnabled` — whether auto-sort is currently on or off
- `debugMode` — whether verbose console logging is enabled

These values never leave your browser. There is no server, no account, no login.

## Where the extension runs

The extension only activates on pages matching `https://claude.ai/*`. It does not read, modify, or observe any other websites.

## What the extension does on claude.ai

On the Claude projects page (`claude.ai/projects`), the extension:

1. Reads the list of project cards rendered by Claude.ai
2. Re-orders them alphabetically (0–9, then A–Z) in your browser's DOM

The project names are used **only** to determine sort order and are never sent anywhere. When Debug Mode is enabled, project names may be printed to your local browser console for troubleshooting purposes; this output never leaves your machine.

## Third-party services

None. The extension contains no third-party libraries, trackers, or analytics SDKs. The optional "Keep Me Connected to Coffee" link in Settings opens the external buymeacoffee.com page in a new tab; following that link is entirely voluntary and governed by Buy Me a Coffee's own privacy policy.

## Permissions explained

| Permission                              | Why it's needed                                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `storage`                               | To save your toggle preferences locally                                                                |
| `activeTab`                             | To communicate with the active Claude.ai tab when you click the extension icon                         |
| `host_permissions: https://claude.ai/*` | To run the sorting content script on Claude.ai and broadcast debug-mode changes to open Claude.ai tabs |

## Contact

For questions or concerns about this policy, open an issue at [github.com/willtchambering](https://github.com/willtchambering/).
