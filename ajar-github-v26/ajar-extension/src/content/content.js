/*
 * Runs on the sites we cover. Reads each feed item as it appears and removes
 * the ones a switched-on mode wants kept away, before they're painted.
 *
 * Nothing is covered, blurred or labelled. The item's box gets
 * `data-ajar-held` and a stylesheet sets it to display:none, so the feed
 * closes up around it.
 */
(function () {
  const A = self.Ajar;
  if (!A || window.__ajarRunning) return;
  window.__ajarRunning = true;

  // Places where people talk are never read, even on a site someone added.
  if (A.neverHere(location.hostname)) return;
  // Sites we know by name have their own rules. Anywhere else we only run
  // because the person added the site (Chrome asked them first).
  const site = A.siteFor(location.hostname) || A.GENERIC_ANY;

  const HELD = "data-ajar-held";
  const READY = "data-ajar-ready";
  const unitSel = site.units.map((u) => u.sel).join(", ");

  /* ---------- styles ---------- */
  // Until settings load (a few milliseconds), feed items stay invisible so
  // nothing slips through on first paint. Failsafe: show after 1.5s anyway.
  const style = document.createElement("style");
  style.textContent = `
    [${HELD}] { display: none !important; }
    html:not([${READY}]) :is(${site.units.map((u) => u.sel).join(", ")}) { visibility: hidden !important; }
  `;
  (document.head || document.documentElement).appendChild(style);
  const failsafe = setTimeout(() => document.documentElement.setAttribute(READY, ""), 1500);

  let compiled = { tests: [], flags: {}, putBack: new Set() };
  let active = false;
  const seen = new WeakMap(); // element -> text we last judged

  /* ---------- reading an item ---------- */

  const textOf = (el) => {
    // Join text nodes with spaces (no layout cost, and words in separate
    // elements don't run together).
    const parts = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n, len = 0;
    while ((n = walker.nextNode()) && len < 6000) {
      const v = n.nodeValue;
      if (v && v.trim()) {
        parts.push(v);
        len += v.length;
      }
    }
    let t = parts.join(" ");
    // Alt text and labels carry names on image-only posts (Instagram, Stories).
    if (el.getAttribute) {
      const own = [el.getAttribute("aria-label"), el.getAttribute("post-title"), el.getAttribute("author")];
      t += " " + own.filter(Boolean).join(" ");
    }
    el.querySelectorAll?.("img[alt], [aria-label]").forEach((n, i) => {
      if (i < 40) t += " " + (n.getAttribute("alt") || n.getAttribute("aria-label") || "");
    });
    return t;
  };

  const linkOf = (el) => {
    const a = el.querySelector?.("a[href*='/status/'], a[href*='/p/'], a[href*='/watch'], a[href*='/comments/'], a[href*='/posts/'], a[href]");
    try {
      return a ? new URL(a.getAttribute("href"), location.href).href : location.href;
    } catch {
      return location.href;
    }
  };

  const ruleFor = (el) => site.units.find((u) => el.matches(u.sel));

  const judge = (el) => {
    const rule = ruleFor(el);
    if (!rule) return;
    const text = textOf((rule.read && rule.read(el)) || el);
    if (seen.get(el) === text) return;
    seen.set(el, text);
    if (rule.maxText && text.length > rule.maxText) return;
    if (rule.minText && text.replace(/\s+/g, " ").trim().length < rule.minText) return;

    const box = (rule.hide && rule.hide(el)) || el;
    if (!active) return;
    const mode = A.match(compiled, text, { isYouTube: !!site.youtube, isNewsSite: site.id === "news" });
    const key = mode ? A.hash(text) : null;
    if (mode && !compiled.putBack.has(key)) {
      if (!box.hasAttribute(HELD)) {
        box.setAttribute(HELD, mode);
        keep(text, linkOf(el), mode, key);
      }
    } else if (box.getAttribute(HELD) && box.getAttribute(HELD) !== "area") {
      // Text changed (or settings did) and it no longer matches.
      box.removeAttribute(HELD);
    }
  };

  /* Tell the background page, which files it under today in Kept aside. */
  const keep = (text, url, mode, key) => {
    const snippet = text.replace(/\s+/g, " ").trim().slice(0, 280);
    A.api.runtime.sendMessage({ type: "hold", item: { site: site.name, text: snippet, url, mode, key } }).catch(() => {});
  };

  /* ---------- whole areas: trending boxes, home feeds ---------- */

  const safeArea = (el) =>
    el !== document.body && el !== document.documentElement && el.tagName !== "MAIN" && !el.querySelector("main, h1:not(a h1)");

  const onFeedPath = () => (site.feedPaths || []).some((r) => r.test(location.pathname));

  const applyAreas = () => {
    document.querySelectorAll(`[${HELD}="area"]`).forEach((el) => el.removeAttribute(HELD));
    if (!active) return;
    const sels = [];
    if (compiled.flags.hideTrending) sels.push(...site.trending);
    if (compiled.flags.hideFeeds && onFeedPath()) sels.push(...site.feeds);
    for (const sel of sels) {
      let list;
      try {
        list = document.querySelectorAll(sel);
      } catch {
        continue; // a selector this browser can't parse
      }
      list.forEach((el) => {
        if ((site.id !== "news" && site.id !== "added") || safeArea(el)) el.setAttribute(HELD, "area");
      });
    }
    // Trending boxes found by their title ("Most read", "What's happening",
    // "LinkedIn News"...). Class names change often; titles rarely do.
    if (compiled.flags.hideTrending) {
      document.querySelectorAll("h2, h3, [role='heading']").forEach((h) => {
        if (!A.TRENDING_HEADINGS.test((h.textContent || "").trim())) return;
        const box = sectionAround(h);
        if (box && safeArea(box)) box.setAttribute(HELD, "area");
      });
    }
  };

  /* Grow from a section title until the next title of the same kind. Checked
     on bbc.com: lands on the whole "Most read" section. */
  const sectionAround = (h) => {
    const same = (x) => x !== h && x.tagName === h.tagName && x.className === h.className;
    let box = h;
    while (box.parentElement && box.parentElement !== document.body) {
      const p = box.parentElement;
      if (p.matches("main, body") || p.textContent.length > 6000) break;
      if ([...p.querySelectorAll(h.tagName)].some((x) => same(x) && !box.contains(x))) break;
      box = p;
    }
    return box === h ? null : box;
  };

  /* ---------- scanning ---------- */

  const scanAll = () => {
    document.querySelectorAll(unitSel).forEach(judge);
    applyAreas();
  };

  const releaseAll = () => {
    document.querySelectorAll(`[${HELD}]`).forEach((el) => el.removeAttribute(HELD));
  };

  let areaTimer = 0;
  const observer = new MutationObserver((records) => {
    if (!active) return;
    const todo = new Set();
    for (const r of records) {
      const node = r.type === "characterData" ? r.target.parentElement : r.target;
      if (!node || node.nodeType !== 1) continue;
      const host = node.closest(unitSel);
      if (host) todo.add(host);
      for (const added of r.addedNodes) {
        if (added.nodeType !== 1) continue;
        if (added.matches(unitSel)) todo.add(added);
        added.querySelectorAll(unitSel).forEach((n) => todo.add(n));
      }
    }
    // Inner units first is fine; the outer one re-reads its full text anyway.
    todo.forEach(judge);
    if (!areaTimer) {
      areaTimer = setTimeout(() => {
        areaTimer = 0;
        applyAreas();
      }, 120);
    }
  });

  /* ---------- settings ---------- */

  const isPausedHere = (s) => A.siteGroupOff(s, site) || s.pausedSites.some((h) => location.hostname === h || location.hostname.endsWith("." + h));

  const skipThisPage = () => site.skip.some((r) => r.test(location.pathname));

  let lastSig = null;
  const apply = (settings) => {
    const next = A.compile(settings);
    const sig = JSON.stringify([next.tests.map((t) => [t.mode, t.notOnNewsSites, t.all.map(String)]), next.flags, [...next.putBack], isPausedHere(settings), skipThisPage()]);
    if (sig === lastSig) return;
    lastSig = sig;
    compiled = next;
    const wasActive = active;
    active = !isPausedHere(settings) && !skipThisPage() && (compiled.tests.length > 0 || compiled.flags.hideTrending || compiled.flags.hideFeeds);
    if (!active) {
      releaseAll();
      if (wasActive) observer.disconnect();
    } else {
      // Re-judge everything with the new rules.
      document.querySelectorAll(`[${HELD}]`).forEach((el) => el.removeAttribute(HELD));
      for (const el of document.querySelectorAll(unitSel)) seen.delete(el);
      scanAll();
      if (!wasActive) observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    }
    clearTimeout(failsafe);
    document.documentElement.setAttribute(READY, "");
  };

  // Single-page apps change path without reloading. Messaging pages must be
  // let go of the moment we arrive there.
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      A.loadSettings().then(apply);
    }
  }, 400);

  A.api.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.settings) apply(A.normalizeSettings(changes.settings.newValue));
  });

  // Recheck end dates and breaks every minute.
  setInterval(() => A.loadSettings().then(apply), 60_000);

  A.loadSettings().then(apply, () => document.documentElement.setAttribute(READY, ""));
})();
