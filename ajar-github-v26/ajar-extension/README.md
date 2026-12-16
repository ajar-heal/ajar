# Ajar for Chrome (v0.26.0)

Keeps the things you're not ready for out of your feeds, until you are.

## Try it
1. Unzip the Chrome zip (or clone this repo).
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and pick the folder that has `manifest.json` in it.
4. Ajar opens by itself. Pin it from the puzzle-piece menu to see the popup.

## What it does
- Looks at feed items on X, Facebook, Instagram, YouTube, Reddit, LinkedIn, Threads, TikTok, Bluesky, Tumblr, Pinterest and about 170 news, sport and entertainment sites.
- Any other site can be added from the toolbar popup ("Look out here too"). Chrome asks once for just that site (optional host permission), and the background registers the same content script there. "Every site" in Where Ajar works asks for all sites at once.
- Mail and chat sites, and message paths, are never read, even when added.
- An item that matches a switched-on mode is hidden. No blur, labels or counts; the feed closes up.
- Never runs on messages or inboxes. People always reach you.
- Anything held is filed by day under More > Privacy > Kept aside, the only way back to it.
- The jar: private notes, optionally to someone, optionally shown again on a day you keep.
- Days to keep (Missing someone): a day, its date, and what would help on it.
- Everything stays in `storage.local`. No account, no network requests, no analytics. Fonts are bundled.

## Layout
```
manifest.json            MV3, plain WebExtensions APIs
src/background.js        files held items under each day
src/content/             per-site selectors, matching and hiding before paint
src/shared/              modes, word lists, matcher, settings, shared UI, styles
src/popup/               toolbar popup
src/options/             main page, More, modes, name, Kept aside, break, hard days, clear
src/options/jar.js       the jar
src/options/days.js      Days to keep
assets/jar/              Steph's jar drawing, slips, flowers
assets/modes/            Steph's hand-drawn mode icons
assets/fonts/            Figtree (SIL OFL, see Figtree-OFL.txt), Pretendard for Korean (SIL OFL, see Pretendard-OFL.txt) and Steph Hand (Steph's own handwriting, used only for the name)
```

## Safari later
The code uses only `browser`/`chrome` promise APIs that Safari 16.4+ supports, so it can be wrapped with `xcrun safari-web-extension-converter` on a Mac.

The Steph Hand font and all drawings are Steph's own work. All rights reserved.

## Privacy
See [PRIVACY.md](PRIVACY.md). Ajar has no servers, accounts or analytics; everything stays in chrome.storage.local. The same policy is shown in the extension under More > Privacy > Privacy policy.
