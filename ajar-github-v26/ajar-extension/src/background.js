/*
 * Background: files held items under the day they were held, so Kept aside
 * can show them later. Writes go through one queue so tabs don't overwrite
 * each other.
 *
 * Storage shape:  kept: { "2026-12-14": [ { id, site, text, url, mode, key, ts } ] }
 * Everything stays in this browser's local storage. Nothing is sent anywhere.
 */
const api = globalThis.browser ?? globalThis.chrome;

const KEEP_DAYS = 60;
const MAX_PER_DAY = 300;

const today = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

const hold = (item) =>
  serial(async () => {
    const { kept = {} } = await api.storage.local.get("kept");
    const day = today();
    const list = kept[day] || [];
    if (list.some((x) => x.key === item.key)) return;
    list.push({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, ...item, ts: Date.now() });
    kept[day] = list.slice(-MAX_PER_DAY);
    const oldest = today(Date.now() - KEEP_DAYS * 864e5);
    for (const d of Object.keys(kept)) if (d < oldest) delete kept[d];
    await api.storage.local.set({ kept });
  });

api.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "hold" && msg.item && sender.tab) {
    const { site, text, url, mode, key } = msg.item;
    return hold({ site: String(site), text: String(text).slice(0, 280), url: String(url), mode: String(mode), key: String(key) }).then(() => true);
  }
  return undefined;
});

api.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    api.tabs.create({ url: api.runtime.getURL("src/options/options.html#/welcome") });
  }
});

/*
 * Sites the person added themselves. Chrome asked them for each one (or once
 * for every site). We run the same reader there, on its general rules.
 */
const EXTRA_ID = "ajar-extra";
const NAMED = new Set((api.runtime.getManifest().content_scripts || []).flatMap((c) => c.matches || []));

const syncExtra = async () => {
  if (!api.scripting || !api.permissions) return;
  const { origins = [] } = await api.permissions.getAll();
  const extra = origins.filter((o) => !NAMED.has(o));
  try {
    await api.scripting.unregisterContentScripts({ ids: [EXTRA_ID] });
  } catch {}
  if (!extra.length) return;
  await api.scripting.registerContentScripts([{
    id: EXTRA_ID,
    matches: extra,
    excludeMatches: [...NAMED],
    js: ["src/shared/api.js", "src/shared/modes.js", "src/content/sites.js", "src/content/content.js"],
    runAt: "document_start",
    allFrames: false,
    persistAcrossSessions: true,
  }]);
};

let syncing = Promise.resolve();
const resync = () => (syncing = syncing.then(syncExtra, syncExtra).catch(() => {}));

api.runtime.onInstalled.addListener(resync);
api.runtime.onStartup?.addListener(resync);
api.permissions?.onAdded.addListener(async (added) => {
  await resync();
  // Start on tabs already open there, so nobody has to reload. (The popup
  // may have closed while Chrome asked, so this is done here.)
  const origins = (added && added.origins) || [];
  if (!origins.length || !api.tabs || !api.scripting) return;
  let tabs = [];
  try { tabs = await api.tabs.query({ url: origins }); } catch {}
  for (const t of tabs) {
    api.scripting.executeScript({
      target: { tabId: t.id },
      files: ["src/shared/api.js", "src/shared/modes.js", "src/content/sites.js", "src/content/content.js"],
    }).catch(() => {});
  }
});
api.permissions?.onRemoved.addListener(resync);
