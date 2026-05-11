
## Repository Structure
```
sorry-dave-i-cant-do-that/
├── src/                    # Extension source — this is what gets packaged
│   ├── manifest.json
│   ├── content/            # Content script that sorts project cards
│   ├── popup/              # Toolbar popup UI
│   ├── settings/           # Settings page
│   └── icons/
├── build.sh                # Packages src/ into a zip for store submission
├── CHANGELOG.md
├── LICENSE                 # MIT
├── PRIVACY.md              # Privacy policy
└── README.md
```

## Building a release zip

```bash
git commit -a -m "<message>"
./build.sh
git tag -a v1.5.2 -m "Release 1.5.2 - Renamed to Sorry Dave I Can't Do That"
git push origin v1.5.2
```
Check if it was pushed to GitHub


This produces `sorry-dave-i-cant-do-that-vX.Y.Z.zip` (version from manifest), ready to upload to the Chrome Web Store, Firefox AMO, or Edge Add-ons.

