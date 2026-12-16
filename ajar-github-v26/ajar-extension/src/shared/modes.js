/*
 * Modes, their default settings, and the matcher that decides whether a
 * piece of a page should be held back.
 *
 * Ground rules (decided with Steph):
 *  - Block ambushes, not people. We only ever look at feeds, recommendations,
 *    trending boxes and headline lists. Messaging pages are never touched.
 *  - When unsure, show. A post is only held when it clearly contains words
 *    tied to a mode the person switched on.
 *  - Held things are simply gone. No counts, labels or blurred previews.
 */
(function () {
  const A = (self.Ajar = self.Ajar || {});

  /* ---------- word lists ---------- */

  const WORDS = {
    memories: [
      "on this day", "years ago today", "year ago today", "your memories",
      "memories with", "look back on", "look back at", "shared a memory",
      "see your memories", "memories from", "#onthisday",
    ],
    familyDays: [
      "mother's day", "mothers day", "mother’s day", "father's day",
      "fathers day", "father’s day", "grandparents day", "grandparents' day",
      "grandparents’ day",
      // v16: other family days.
      "parents' day", "parents’ day", "parents day", "어버이날", "어머니날", "아버지날",
      "siblings day", "sibling day", "siblings' day", "siblings’ day",
      "mothering sunday", "mom's day", "mum's day",
    ],
    birthday: ["birthday", "bday", "b-day"],
    // Things a site puts in front of you with their name on it (Steph chose
    // this over hiding every post with the name: people's own posts stay).
    nameNudges: [
      "people you may know", "you may know", "you might know", "suggested for you",
      "friend suggestion", "add friend", "follow back", "reconnect with",
      "was tagged", "were tagged", "tagged you", "tagged in", "photos of you and",
      "memories with", "a memory with", "years ago", "on this day", "look back",
      "remember this", "say happy", "wish them", "send a wish",
    ],
    newsAll: [
      "breaking news", "breaking:", "live updates", "developing story",
      "just in:", "headlines", "president", "prime minister", "parliament",
      "congress", "senate", "government", "minister",
    ],
    elections: [
      "election", "elections", "ballot", "ballots", "polls", "polling",
      "candidate", "candidates", "campaign trail", "voters", "vote count",
      "electoral", "primaries", "referendum",
    ],
    war: [
      "war", "invasion", "airstrike", "airstrikes", "air strike",
      "missile", "missiles", "troops", "ceasefire", "shelling", "bombing",
      "frontline", "front line", "casualties", "hostages",
    ],
    jobs: [
      "thrilled to announce", "excited to announce", "happy to share",
      "pleased to announce", "proud to announce", "new position", "new role",
      "starting a new position", "starting a new role", "got promoted",
      "been promoted", "my promotion", "accepted an offer", "joined the team",
      "joining the team", "work anniversary", "congratulate", "new job",
      "first day at", "signed with", "offer letter",
    ],
    weddings: [
      "got engaged", "we're engaged", "we’re engaged", "just engaged", "engagement ring", "she said yes", "he said yes", "wedding",
      "married", "just married", "newlyweds", "honeymoon", "baby shower",
      "gender reveal", "pregnant", "pregnancy", "we're expecting",
      "we’re expecting", "it's a boy", "it's a girl", "it’s a boy",
      "it’s a girl", "newborn", "welcome to the world", "due date",
      "baby bump", "new baby",
    ],
    holidays: [
      "vacation", "on holiday", "holiday in", "getaway", "trip to",
      "wanderlust", "resort", "travel diaries", "jet lag", "jetlag",
      "passport stamp", "beach day", "island life", "bali", "maldives",
      "santorini", "amalfi", "tulum", "#travel", "abroad",
    ],
    homes: [
      "new car", "new ride", "keys to our", "got the keys", "new home",
      "new house", "first home", "first house", "homeowner", "homeowners",
      "dream home", "housewarming", "closing day", "bought a house",
      "bought our first", "just bought",
    ],
    // v15, opt-in (Steph 12-17): Giving it space can also keep love and
    // breakup posts away, and Missing someone hard news about loss.
    love: [
      "happy anniversary", "our anniversary", "anniversary", "valentine's", "valentine’s",
      "valentines", "valentine", "date night", "couple goals", "#couplegoals",
      "soulmate", "my person", "my love", "my boyfriend", "my girlfriend", "my bf", "my gf",
      "got engaged", "we're engaged", "we’re engaged", "she said yes", "he said yes",
      "proposal", "honeymoon", "love of my life",
    ],
    heartbreak: [
      "breakup", "break up", "broke up", "breaking up", "heartbreak", "heartbroken",
      "my ex", "your ex", "an ex", "moving on", "move on from", "getting over",
      "single again", "situationship", "no contact", "closure", "divorce", "divorced",
    ],
    loss: [
      "passed away", "has died", "died", "dies at", "dead at", "found dead", "killed",
      "fatal", "fatally", "tragic", "tragedy", "funeral", "obituary", "memorial service",
      "rest in peace", "terminal", "hospice", "cancer", "icu", "crash", "accident",
      "overdose", "suicide", "shooting", "graphic", "disturbing", "last moments",
    ],
    // "Extra quiet" on a day you keep: no ads, no sales, nothing loud.
    loud: [
      "sponsored", "promoted", "advertisement", "sale", "on sale", "flash sale",
      "% off", "discount", "deal", "deals", "shop now", "buy now", "order now",
      "limited time", "last chance", "free shipping", "black friday",
      "cyber monday", "breaking news", "breaking:", "just in:", "viral",
    ],
  };
  A.WORDS = WORDS;

  // Where "Share Ajar" points. PLACEHOLDER: the domain isn't secured yet;
  // change this one line once it is.
  // No domain yet (ajar.app is taken). Until there is one, Share sends words only.
  A.SHARE_URL = "";

  /* ---------- the six modes ---------- */

  /* v15 copy options, waiting on Steph's pick. */
  A.LOVE_LOOK = A.LOVE_LOOK || "b"; // Steph chose b (12-17)
  A.COPY_LOVE = {
    a: ["Couples, dates and anniversaries", "Breakup and heartbreak posts"],
    b: ["Other people’s love stories", "Posts about breakups and exes"],
    c: ["Happy couple posts", "Sad breakup posts and quotes"],
  };
  A.LOSS_LOOK = A.LOSS_LOOK || "b"; // Steph chose b (12-17)
  A.COPY_LOSS = {
    a: "News about death, accidents and illness",
    b: "Sudden, sad news that comes out of nowhere",
    c: "Hard stories about losing someone",
  };

  A.MODES = [
    {
      id: "missing", short: "After a loss", title: "Missing someone", ink: "#5C4E75", bg: "#E0D8EB",
      blurb: "For after a loss. Family and friends always reach you. I only stop the reminders nobody asked for.",
      listLabel: "Who", listKey: "people", listHint: "Add a name",
      keep: [
        { key: "memories", label: "Old photos and posts from this day, years ago" },
        { key: "familyDays", label: "Mother’s Day, Father’s Day and other family days" },
        { key: "birthdays", label: "Birthday reminders, memories and suggestions with their name" },
        { key: "loss", get label() { return A.COPY_LOSS[A.LOSS_LOOK] || A.COPY_LOSS.a; } },
      ],
      note: "Posts from people you follow that mention them still show. I only stop the reminders nobody asked for.",
    },
    {
      id: "space", short: "After a breakup", title: "Giving it space", ink: "#824A4D", bg: "#EED4D4",
      blurb: "For after a breakup. Their messages still reach you. I just stop the rest from popping up out of nowhere.",
      listLabel: "Who", listKey: "people", listHint: "A name or @handle",
      keep: [
        { key: "posts", label: "Their posts and stories, and posts about them" },
        { key: "love", get label() { return (A.COPY_LOVE[A.LOVE_LOOK] || A.COPY_LOVE.a)[0]; } },
        { key: "heartbreak", get label() { return (A.COPY_LOVE[A.LOVE_LOOK] || A.COPY_LOVE.a)[1]; } },
      ],
    },
    {
      id: "watched", short: "Shows, games, matches", title: "Haven’t watched yet", ink: "#805435", bg: "#F5DCC6",
      blurb: "Shows, games, matches. Anything you want to see for yourself first.",
      listLabel: "What", listKey: "titles", listHint: "A show, game or match",
      keep: [
        { key: "posts", label: "Fan posts and recaps" },
        { key: "youtube", label: "YouTube titles and comments" },
      ],
      note: "I go by words. A thumbnail with no text can still slip through.",
      caughtUp: true,
    },
    {
      id: "news", short: "All of it, or some topics", title: "Quiet from the news", ink: "#425C6B", bg: "#D9E3E7",
      blurb: "All of it, or just the topics that are too much right now.",
      listLabel: "Topics", listKey: "topics", listHint: "Add a topic",
      presetTopics: [
        { key: "everything", label: "Everything" },
        { key: "elections", label: "Elections" },
        { key: "war", label: "War" },
      ],
      keep: [
        { key: "trending", label: "Trending and most-read boxes" },
      ],
      note: "Opening a news site yourself still works. I just keep the topics away from your feeds and headline lists.",
    },
    {
      id: "comparing", short: "Other people’s highlights", title: "Less comparing", ink: "#505E3D", bg: "#E1E7D3",
      blurb: "For when other people's highlights are getting to you.",
      listLabel: "What’s hard to see right now", listKey: "extra", listHint: "Anything else",
      presetTopics: [
        { key: "jobs", label: "Job news and promotions" },
        { key: "weddings", label: "Weddings and babies" },
        { key: "holidays", label: "Holidays abroad" },
        { key: "homes", label: "New cars, new homes" },
      ],
      keep: [],
      note: "This works on the web. Instagram’s feed inside the phone app is out of my reach.",
    },
    {
      id: "headsdown", short: "Exams, deadlines, big weeks", title: "Heads down", ink: "#725E28", bg: "#F2E5BE",
      blurb: "Exams, deadlines, a big week. Fewer pulls on your attention until it's over.",
      listLabel: "What for", listKey: "label", listHint: "Finals, a deadline…",
      single: true,
      keep: [
        { key: "feeds", label: "Home feeds and recommendations" },
        { key: "trending", label: "Trending boxes" },
      ],
      note: "Search and pages you open yourself still work. Nothing you missed gets pushed at you after.",
    },
  ];
  A.modeById = (id) => A.MODES.find((m) => m.id === id);

  A.defaultSettings = () => ({
    v: 1,
    modes: {
      missing: { on: false, since: null, ends: null, people: [], aka: {}, days: [], keep: { memories: true, familyDays: true, birthdays: true, loss: false } },
      space: { on: false, since: null, ends: null, people: [], aka: {}, keep: { posts: true, love: false, heartbreak: false } },
      watched: { on: false, since: null, ends: null, titles: [], keep: { posts: true, youtube: true } },
      news: { on: false, since: null, ends: null, presets: { everything: false, elections: true, war: true }, topics: [], keep: { trending: true } },
      comparing: { on: false, since: null, ends: null, presets: { jobs: true, weddings: true, holidays: true, homes: true }, extra: [], keep: {} },
      headsdown: { on: false, since: null, ends: null, label: [], keep: { feeds: true, trending: true } },
    },
    pausedSites: [],
    sitesOff: [], // Where Ajar works groups switched off (all on by default)
    breakUntil: 0, // ms timestamp; Infinity is stored as -1
    putBack: [],
  });

  /* Fill in anything missing (older saves, new keys). */
  A.normalizeSettings = (s) => {
    const d = A.defaultSettings();
    if (!s || typeof s !== "object") return d;
    const out = { ...d, ...s, modes: { ...d.modes } };
    for (const id of Object.keys(d.modes)) {
      const cur = (s.modes && s.modes[id]) || {};
      out.modes[id] = { ...d.modes[id], ...cur, keep: { ...d.modes[id].keep, ...(cur.keep || {}) } };
      if (d.modes[id].presets) out.modes[id].presets = { ...d.modes[id].presets, ...(cur.presets || {}) };
    }
    return out;
  };

  /* ---------- time helpers ---------- */

  A.today = (t = Date.now()) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  A.isModeActive = (m, now = Date.now()) => {
    if (!m || !m.on) return false;
    if (m.ends && A.today(now) > m.ends) return false; // ends is the last day, inclusive
    return true;
  };

  /* "Paused until tomorrow" / "Paused until 3:40 PM" */
  A.breakLabel = (until) => {
    const d = new Date(until);
    if (A.today(until) === A.today()) return `Paused until ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    if (A.today(until) === A.today(Date.now() + 864e5)) return "Paused until tomorrow";
    return `Paused until ${d.toLocaleDateString("en-US", { weekday: "long" })}`;
  };

  A.breakChip = (until) => (until === -1 ? "Paused until you turn it back on" : A.breakLabel(until));
  A.breakSentence = (until) => {
    if (until === -1) return "Everything is showing up normally. I’ll stay off until you turn me back on.";
    if (A.today(until) === A.today()) return `Everything is showing up normally for now. I’ll switch back on at ${new Date(until).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.`;
    return "Everything is showing up normally today. I’ll switch back on tomorrow morning.";
  };

  A.onBreak = (s, now = Date.now()) => s.breakUntil === -1 || (s.breakUntil && s.breakUntil > now);

  const fmtDay = (iso, opts) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", opts);
  A.fmtDay = fmtDay;

  /* The quiet line under a mode's name. */
  A.subline = (def, m) => {
    if (def.id === "space" && !(m.people || []).length) return "Add who to start";
    if (def.id === "watched" && !(m.titles || []).length) return "Add a show to start";
    if (m.ends) {
      const label = def.single && m.label && m.label[0] ? `${m.label[0]}, ` : "";
      return `Until ${label}${fmtDay(m.ends, { month: "short", day: "numeric" })}`;
    }
    if (def.caughtUp) return "Until I’m caught up";
    if (m.since) return `Since ${fmtDay(A.today(m.since), { month: "short", day: "numeric" })}`;
    return "Until I say so";
  };

  /* ---------- days to keep (Missing someone) ----------
     day: { id, name, md: "MM-DD", feel: "photos" | "quiet" | "extra", who, quietOn: "YYYY-MM-DD" | null } */
  A.FEELS = [
    { key: "photos", label: "Show photos I pick, just that day", short: "Photos you picked" },
    { key: "quiet", label: "Keep it quiet like any other day", short: "Quiet" },
    { key: "extra", label: "Extra quiet: no ads, no sales, nothing loud", short: "Extra quiet" },
  ];
  A.fmtMD = (md) => new Date(`2000-${md}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  A.fmtMDShort = (md) => new Date(`2000-${md}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  /* "Her birthday" -> "her birthday", "Nonna’s birthday" stays. For "It’s ___." */
  A.dayPhrase = (name) => {
    const n = (name || "").trim() || "a day you keep";
    return /^(her|his|their|my|our|the|a|an)\b/i.test(n) ? n[0].toLowerCase() + n.slice(1) : n;
  };

  // "Actually, keep today quiet" turns that one day quiet, this year only.
  A.dayFeel = (day, now = Date.now()) => (day.quietOn === A.today(now) ? "quiet" : day.feel);
  A.daysToday = (s, now = Date.now()) => {
    const m = s.modes.missing;
    if (!A.isModeActive(m, now)) return [];
    const md = A.today(now).slice(5);
    return (m.days || []).filter((d) => d.md === md);
  };

  /* ---------- matching ---------- */

  const strip = (s) =>
    s.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");

  // Scripts that don't put spaces between words (or glue particles on, like
  // Korean) get plain substring matching. Everything else matches whole words.
  const NO_BOUNDARY = /[぀-ヿ㐀-鿿가-힯฀-๿]/;
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const termSource = (raw) => {
    let t = strip(String(raw)).trim();
    if (!t) return null;
    const handle = t.startsWith("@") || t.startsWith("#");
    if (handle) t = t.slice(1);
    if (!t) return null;
    const body = escape(t).replace(/ /g, "[\\s\\-_]*");
    if (NO_BOUNDARY.test(t)) return body;
    const start = /^[\p{L}\p{N}]/u.test(t) ? "(?<![\\p{L}\\p{N}])" : "";
    const end = /[\p{L}\p{N}]$/u.test(t) ? "(?![\\p{L}\\p{N}])" : "";
    return start + body + end;
  };

  const anyOf = (terms) => {
    const parts = [...new Set(terms)].map(termSource).filter(Boolean);
    if (!parts.length) return null;
    return new RegExp(parts.join("|"), "iu");
  };

  /*
   * Turn settings into a list of tests plus a few page-level flags.
   * Each test: { mode, all: [RegExp, ...] } — every regex must hit.
   */
  A.compile = (settings, now = Date.now()) => {
    const s = A.normalizeSettings(settings);
    const tests = [];
    const flags = { hideTrending: false, hideFeeds: false, youtube: false };
    if (A.onBreak(s, now)) return { tests, flags, putBack: new Set(s.putBack) };
    const add = (mode, ...rs) => {
      if (rs.every(Boolean)) tests.push({ mode, all: rs });
    };
    const M = s.modes;

    if (A.isModeActive(M.missing, now)) {
      const m = M.missing;
      if (m.keep.memories) add("missing", anyOf(WORDS.memories));
      if (m.keep.familyDays) add("missing", anyOf(WORDS.familyDays));
      // v13: each person can carry other names they went by (m.aka).
      const names = [...m.people, ...m.people.flatMap((p) => (m.aka || {})[p] || [])];
      if (m.keep.birthdays && names.length) {
        add("missing", anyOf(names), anyOf(WORDS.birthday));
        add("missing", anyOf(names), anyOf(WORDS.nameNudges));
      }
      if (A.daysToday(s, now).some((d) => A.dayFeel(d, now) === "extra")) add("missing", anyOf(WORDS.loud));
      if (m.keep.loss) add("missing", anyOf(WORDS.loss));
    }
    if (A.isModeActive(M.space, now)) {
      const m = M.space;
      const names = [...m.people, ...m.people.flatMap((p) => (m.aka || {})[p] || [])];
      if (m.keep.posts && names.length) add("space", anyOf(names));
      if (m.keep.love) add("space", anyOf(WORDS.love));
      if (m.keep.heartbreak) add("space", anyOf(WORDS.heartbreak));
    }
    if (A.isModeActive(M.watched, now)) {
      const m = M.watched;
      if (m.titles.length && (m.keep.posts || m.keep.youtube)) {
        add("watched", anyOf(m.titles));
        flags.youtube = !!m.keep.youtube;
        flags.watchedPosts = !!m.keep.posts;
      }
    }
    if (A.isModeActive(M.news, now)) {
      const m = M.news;
      const terms = [...m.topics];
      if (m.presets.elections) terms.push(...WORDS.elections);
      if (m.presets.war) terms.push(...WORDS.war);
      add("news", anyOf(terms));
      if (m.presets.everything) {
        // "Everything" quiets news in feeds. A news site you open yourself is
        // a choice, so there we only take away trending boxes and the topics.
        const r = anyOf([...WORDS.newsAll, ...WORDS.elections, ...WORDS.war]);
        if (r) tests.push({ mode: "news", all: [r], notOnNewsSites: true });
      }
      if (m.keep.trending) flags.hideTrending = true;
    }
    if (A.isModeActive(M.comparing, now)) {
      const m = M.comparing;
      const terms = [...m.extra];
      for (const k of ["jobs", "weddings", "holidays", "homes"]) if (m.presets[k]) terms.push(...WORDS[k]);
      add("comparing", anyOf(terms));
    }
    if (A.isModeActive(M.headsdown, now)) {
      const m = M.headsdown;
      if (m.keep.feeds) flags.hideFeeds = true;
      if (m.keep.trending) flags.hideTrending = true;
    }
    return { tests, flags, putBack: new Set(s.putBack) };
  };

  /* Returns the id of the mode that wants this text held, or null. */
  A.match = (compiled, text, { isYouTube = false, isNewsSite = false } = {}) => {
    if (!text || !compiled.tests.length) return null;
    const t = strip(text);
    for (const test of compiled.tests) {
      if (test.notOnNewsSites && isNewsSite) continue;
      if (test.mode === "watched") {
        // The two "Haven't watched yet" switches split by site.
        if (isYouTube ? !compiled.flags.youtube : !compiled.flags.watchedPosts) continue;
      }
      if (test.all.every((r) => r.test(t))) return test.mode;
    }
    return null;
  };

  /* Small stable hash, used to remember things the person put back. */
  A.hash = (text) => {
    const t = strip(text).slice(0, 400);
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return (h >>> 0).toString(36);
  };

  /* ---------- storage ---------- */

  A.loadSettings = async () => {
    const r = await A.api.storage.local.get("settings");
    return A.normalizeSettings(r.settings);
  };
  A.saveSettings = (s) => A.api.storage.local.set({ settings: s });
  A.updateSettings = async (fn) => {
    const s = await A.loadSettings();
    const next = fn(s) || s;
    await A.saveSettings(next);
    return next;
  };
})();
