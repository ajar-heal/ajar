# Ajar browser extension (v4 prototype)

Keeps the things you're not ready for out of your feeds, until you are.

## Try it in Chrome (or Edge, Arc, Brave)
1. Unzip `ajar-extension-v4.zip`.
2. Go to `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped `ajar-extension` folder.
4. Settings opens by itself. Switch on a mode and add names or titles.
5. Pin Ajar from the puzzle-piece menu to see the popup.

## What it does
- Reads feed items on X, Facebook, Instagram, YouTube, Reddit, LinkedIn and ~40 news sites.
- An item that matches a switched-on mode gets `display:none`. No blur, labels or counts; the feed closes up.
- Never runs on messaging pages (X messages, Messenger, Instagram Direct, Reddit chat, LinkedIn messaging).
- Held items are filed by day in Settings > Privacy > Kept aside, the only way back to them. "Put back" lets one show again.
- Everything is in `storage.local`. No network requests, no analytics. The font is bundled.

## Layout
```
manifest.json            MV3, plain WebExtensions APIs
src/background.js        files held items under each day (serialized writes)
src/content/sites.js     per-site selectors: units, trending boxes, home feeds, paths to skip
src/content/content.js   MutationObserver, matching, hiding before paint
src/shared/modes.js      the six modes, word lists, matcher, settings
src/popup/               toolbar popup ("On your computer" boards 1 and 2)
src/options/             Settings, modes, Kept aside, break, hard days, clear
assets/modes/            Steph's hand-drawn mode icons (SVG)
```

## Safari (Mac, iPhone, iPad)
The code uses only `browser`/`chrome` promise APIs that Safari supports (16.4+). To wrap it:
```
xcrun safari-web-extension-converter ./ajar-extension --app-name Ajar --bundle-identifier app.ajar
```
That makes an Xcode project with a macOS and an iOS target. On iPhone it covers Safari only.

## Live check (Dec 15, 2026, in Steph's Chrome, structure only)
| Site | Result |
|---|---|
| YouTube (signed in) | v3 selectors matched home tiles and Shorts. News shelves now found by title. |
| Instagram (signed in) | Posts are `article`, matched. Stories tray not seen on that screen. |
| X (signed out) | **v3 missed everything.** X dropped `data-testid`; posts are `li > div[role=article]`. Fixed in v4. Home feed and trending sidebar need a signed-in check. |
| LinkedIn (signed in) | **v3 missed everything.** Posts are children of `[data-testid=mainFeed]`. Fixed in v4. |
| BBC | Headlines matched, but v3 could hide a headline and leave its photo. v4 hides the whole card; "Most read" found by title. |
| Reddit | Not checked (browser tool can't open it). |
| Facebook | Not checked (account was on an email confirmation page). |

## Known limits
- Selectors for big sites are best guesses and need checking on the live sites. When one stops matching, the page just shows as usual.
- Matching is by words. Images with no text can slip through.
- Gmail is not handled here (planned server-side via Gmail labels).
- "Like and follower counts" from Less comparing is not built yet.
