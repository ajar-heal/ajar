/*
 * The sites we cover, and where their feeds live on the page.
 *
 *  units        - pieces of a feed we read one by one (a post, a video tile).
 *                 `sel` finds it, `hide` (optional) picks the box to remove so
 *                 the feed closes up with no gap.
 *  trending     - "what's happening" style boxes. Removed whole when a mode
 *                 asks for quiet from trending.
 *  feeds        - home feeds and recommendation rails. Removed whole only
 *                 in Heads down.
 *  skip         - paths we never touch. Messages from people always come
 *                 through, so inboxes and chats are off limits.
 *
 * Big sites change their markup often. Every selector here is a best guess
 * that needs checking against the live site; when one stops matching, the
 * page simply shows as usual (when unsure, show).
 */
(function () {
  const A = (self.Ajar = self.Ajar || {});

  const NEWS_HOSTS = [
    // English-language news
    "bbc.com", "bbc.co.uk", "cnn.com", "nytimes.com", "theguardian.com",
    "washingtonpost.com", "reuters.com", "apnews.com", "nbcnews.com",
    "cbsnews.com", "abcnews.go.com", "foxnews.com", "npr.org", "aljazeera.com",
    "news.google.com", "news.yahoo.com", "independent.co.uk", "telegraph.co.uk",
    "dailymail.co.uk", "sky.com", "usatoday.com", "politico.com",
    "bloomberg.com", "theatlantic.com", "axios.com", "time.com",
    "abc.net.au", "cbc.ca", "scmp.com", "straitstimes.com", "theverge.com",
    "wsj.com", "ft.com", "economist.com", "latimes.com", "nypost.com",
    "huffpost.com", "buzzfeed.com", "buzzfeednews.com", "vox.com", "msn.com",
    "newsweek.com", "thehill.com", "cnbc.com", "forbes.com", "businessinsider.com",
    "theglobeandmail.com", "smh.com.au", "news.com.au", "nzherald.co.nz",
    "irishtimes.com", "rte.ie", "mirror.co.uk", "thesun.co.uk", "metro.co.uk",
    "standard.co.uk", "inews.co.uk", "dw.com", "france24.com", "euronews.com",
    // Korea, Japan, China, Taiwan
    "yna.co.kr", "chosun.com", "joongang.co.kr", "hani.co.kr", "news.naver.com",
    "news.daum.net", "donga.com", "khan.co.kr", "hankookilbo.com", "kbs.co.kr",
    "imbc.com", "sbs.co.kr", "jtbc.co.kr", "ytn.co.kr", "mk.co.kr", "hankyung.com",
    "koreaherald.com", "koreatimes.co.kr", "nhk.or.jp", "asahi.com", "mainichi.jp",
    "yomiuri.co.jp", "nikkei.com", "news.yahoo.co.jp", "japantimes.co.jp",
    "caixinglobal.com", "taipeitimes.com", "udn.com",
    // India, Southeast Asia, Middle East, Africa
    "timesofindia.indiatimes.com", "hindustantimes.com", "thehindu.com",
    "indianexpress.com", "ndtv.com", "dawn.com", "channelnewsasia.com",
    "rappler.com", "inquirer.net", "thestar.com.my", "bangkokpost.com",
    "vnexpress.net", "jakartapost.com", "kompas.com", "arabnews.com",
    "thenationalnews.com", "timesofisrael.com", "haaretz.com", "news24.com",
    "nation.africa", "premiumtimesng.com", "punchng.com", "allafrica.com",
    // Europe and Latin America
    "lemonde.fr", "lefigaro.fr", "spiegel.de", "zeit.de", "faz.net", "bild.de",
    "elpais.com", "elmundo.es", "corriere.it", "repubblica.it", "nos.nl",
    "svt.se", "nrk.no", "yle.fi", "publico.pt", "clarin.com", "lanacion.com.ar",
    "folha.uol.com.br", "g1.globo.com", "estadao.com.br", "eluniversal.com.mx",
    "milenio.com", "eltiempo.com", "infobae.com",
    // Sport, film, TV, games: where spoilers live
    "espn.com", "skysports.com", "theathletic.com", "goal.com", "bleacherreport.com",
    "cbssports.com", "nba.com", "nfl.com", "mlb.com", "fifa.com", "uefa.com",
    "premierleague.com", "olympics.com", "imdb.com", "rottentomatoes.com",
    "metacritic.com", "variety.com", "hollywoodreporter.com", "deadline.com",
    "ew.com", "tvline.com", "screenrant.com", "cbr.com", "collider.com",
    "vulture.com", "avclub.com", "ign.com", "polygon.com", "kotaku.com",
    "gamespot.com", "fandom.com", "soompi.com", "allkpop.com", "dispatch.co.kr",
    "people.com", "eonline.com", "tmz.com", "pagesix.com",
  ];

  /*
   * The card around a headline: climb from the heading while the parent still
   * holds only this one heading and stays small. Checked on bbc.com (Dec 2026):
   * this lands on the whole card, image included, so nothing half-hidden is left.
   */
  const HEADS = "h1, h2, h3, h4";
  const cardAround = (el) => {
    let box = el.closest(HEADS) || el;
    while (box.parentElement && box.parentElement !== document.body) {
      const p = box.parentElement;
      if (p.matches("main, header, nav, footer, body") || p.querySelectorAll(HEADS).length > 1 || p.textContent.length > 900) break;
      box = p;
    }
    return box;
  };
  A.cardAround = cardAround;

  /* Section titles that mark a trending / most-read box, in English and Korean. */
  A.TRENDING_HEADINGS = /^(most read|most watched|most viewed|most popular|trending|what[’']s happening|today[’']s news|top news|breaking news|linkedin news|트렌드|실시간 트렌드|지금 무슨 일이|많이 본|가장 많이 본|linkedin 뉴스)/i;

  const GENERIC_NEWS = {
    id: "news",
    name: "News sites",
    hosts: NEWS_HOSTS,
    // A headline teaser: the smallest card-ish box around a linked headline.
    units: [
      {
        // Headlines only. (v3 also matched [data-testid*=card], which on BBC
        // hit tiny metadata spans and could hide a headline but leave its photo.)
        sel: "h1 a[href], h2 a[href], h3 a[href], h4 a[href], a[href] h2, a[href] h3, a[href] h4",
        hide: cardAround,
        read: cardAround, // read the whole card, not just the headline
      },
      {
        // Headline lists made of plain links (ESPN "Top Headlines", most
        // sidebars). Short menu links are left alone (minText).
        sel: "li > a[href]:not(nav a, header a, footer a, [role='navigation'] a)",
        minText: 25,
        hide: (el) => el.parentElement,
        read: (el) => el.parentElement,
      },
    ],
    trending: [
      "[class*='trending' i]", "[class*='most-read' i]", "[class*='mostread' i]",
      "[class*='most-popular' i]", "[class*='mostpopular' i]", "[class*='most-viewed' i]",
      "[data-component*='most-read' i]", "[aria-label*='most read' i]",
      "[aria-label*='trending' i]", "[aria-label*='most popular' i]",
    ],
    feeds: [],
    skip: [],
  };

  A.SITES = [
    {
      id: "x",
      name: "X",
      hosts: ["x.com", "twitter.com"],
      units: [
        // Dec 2026 X markup (checked live): li > div[role=article] > article. No data-testid.
        { sel: "li > div[role='article']", hide: (el) => el.closest("li") || el },
        // Older X markup, kept in case some pages still use it.
        { sel: "article[data-testid='tweet']", hide: (el) => el.closest("[data-testid='cellInnerDiv']") || el },
        { sel: "[data-testid='trend']" },
        { sel: "[data-testid='UserCell']", hide: (el) => el.closest("[data-testid='cellInnerDiv']") || el },
      ],
      trending: [
        "[aria-label='Timeline: Trending now']",
        "[data-testid='sidebarColumn'] section:has([data-testid='trend'])",
        "[data-testid='sidebarColumn'] div:has(> div > [aria-label='Timeline: Trending now'])",
      ],
      feeds: [
        "[data-testid='primaryColumn'] [aria-label^='Timeline: Your Home Timeline']",
        "[data-testid='primaryColumn'] [aria-label^='Timeline: Explore']",
        "[data-testid='sidebarColumn'] [aria-label='Who to follow']",
      ],
      feedPaths: [/^\/home\/?$/, /^\/explore/],
      skip: [/^\/messages/, /^\/i\/chat/, /^\/i\/communitynotes/],
    },
    {
      id: "facebook",
      name: "Facebook",
      hosts: ["facebook.com"],
      units: [
        {
          sel: "div[role='feed'] > div, div[data-pagelet^='FeedUnit'], div[role='article']",
          hide: (el) => el.closest("div[role='feed'] > div") || el,
        },
      ],
      trending: [],
      feeds: ["div[role='feed']", "div[role='main'] [aria-label='Stories']", "[data-pagelet='Stories']"],
      feedPaths: [/^\/?$/, /^\/watch/],
      // Messenger is people talking. Memories you open yourself are your choice.
      skip: [/^\/messages/, /^\/memories/, /^\/onthisday/],
    },
    {
      id: "instagram",
      name: "Instagram",
      hosts: ["instagram.com"],
      units: [
        { sel: "article" },
        { sel: "[aria-label*='Story by' i]", hide: (el) => el.closest("li") || el },
      ],
      trending: [],
      feeds: ["main article", "main [role='menu']"],
      feedPaths: [/^\/?$/, /^\/explore/, /^\/reels/],
      skip: [/^\/direct/],
    },
    {
      id: "youtube",
      name: "YouTube",
      hosts: ["youtube.com"],
      youtube: true,
      units: [
        {
          sel: [
            "ytd-rich-item-renderer", "ytd-video-renderer", "ytd-compact-video-renderer",
            "ytd-grid-video-renderer", "ytd-reel-item-renderer", "ytd-playlist-renderer",
            "ytd-radio-renderer", "yt-lockup-view-model", "ytm-shorts-lockup-view-model",
            "ytd-comment-thread-renderer", "ytd-post-renderer", "ytd-backstage-post-thread-renderer",
          ].join(", "),
          // Don't remove an inner lockup and leave its grid cell behind.
          hide: (el) => el.closest("ytd-rich-item-renderer") || el,
        },
      ],
      trending: [
        "ytd-rich-section-renderer:has([title*='news' i])",
        "ytd-rich-shelf-renderer:has(#title[title*='news' i])",
      ],
      feeds: [
        "ytd-browse[page-subtype='home'] ytd-rich-grid-renderer",
        "ytd-watch-flexy #related",
        "ytd-browse[page-subtype='home'] ytd-rich-shelf-renderer",
        "ytd-reel-shelf-renderer",
      ],
      feedPaths: [/^\/?$/, /^\/watch/, /^\/shorts/, /^\/feed\/trending/],
      skip: [],
    },
    {
      id: "reddit",
      name: "Reddit",
      hosts: ["reddit.com"],
      units: [
        { sel: "shreddit-post", hide: (el) => el.closest("article") || el },
        { sel: "shreddit-comment" },
        { sel: "div.thing[data-fullname^='t3_']" }, // old.reddit
        { sel: "[data-testid='post-container']" },
      ],
      trending: [
        "faceplate-tracker[noun='trending_carousel']", "[data-testid='trending-carousel']",
        "shreddit-gallery-carousel", "[id*='popular-posts' i]",
      ],
      feeds: ["shreddit-feed", "#siteTable", "[data-testid='frontpage-sidebar']"],
      feedPaths: [/^\/?$/, /^\/r\/popular/, /^\/r\/all/, /^\/best/, /^\/hot/, /^\/new\/?$/],
      skip: [/^\/message/, /^\/chat/],
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      hosts: ["linkedin.com"],
      units: [
        // Dec 2026 LinkedIn markup (checked live): each post is a direct child of the main feed list.
        { sel: "[data-testid='mainFeed'] > div" },
        {
          sel: "div.feed-shared-update-v2, div[data-urn^='urn:li:activity'], div[data-view-name='feed-full-update']",
          hide: (el) => el.closest("div[data-id^='urn:li:activity'], div[data-urn^='urn:li:activity']") || el,
        },
        { sel: "article.nt-card, div.nt-card" }, // notifications: "Congratulate X on..."
      ],
      trending: ["#feed-news-module", "[data-view-name='news-module']", "aside .news-module"],
      feeds: ["[data-testid='mainFeed']", "main .scaffold-finite-scroll", "main [data-finite-scroll-hotkey-context='FEED']"],
      feedPaths: [/^\/feed\/?$/],
      skip: [/^\/messaging/],
    },
    {
      // Newer social sites. Their markup isn't checked live yet: we read any
      // post-shaped box, and when nothing matches the page shows as usual.
      id: "social",
      name: "Threads, TikTok, Bluesky, Tumblr, Pinterest",
      hosts: ["threads.net", "threads.com", "tiktok.com", "bsky.app", "tumblr.com", "pinterest.com"],
      units: [
        { sel: "[data-e2e='recommend-list-item-container'], [data-e2e='user-post-item']" }, // TikTok
        { sel: "[data-testid^='feedItem-'], [data-testid^='postThreadItem-']" },          // Bluesky
        { sel: "[data-test-id='pin'], [data-grid-item='true']" },                         // Pinterest
        { sel: "[data-pressable-container]" },                                           // Threads (checked live 12-16)
        { sel: "article, div[role='article']", hide: (el) => el.closest("li, [data-pressable-container]") || el },
      ],
      trending: ["[aria-label*='trending' i]", "[class*='trending' i]"],
      feeds: [],
      skip: [/^\/messages/, /^\/direct/, /^\/inbox/, /^\/chat/, /^\/dm/],
    },
    GENERIC_NEWS,
  ];

  A.siteFor = (hostname) => {
    const h = hostname.replace(/^www\./, "").replace(/^m\./, "").replace(/^mobile\./, "");
    for (const site of A.SITES) {
      if (site.hosts.some((d) => h === d || h.endsWith("." + d))) return site;
    }
    return null;
  };

  /* Where Ajar works: the groups people can switch off (all on by default). */
  A.SITE_GROUPS = [
    { key: "big", ids: ["instagram", "x", "facebook"], t: "Instagram, X, Facebook", s: "Home feeds, suggested posts, trending" },
    { key: "youtube", ids: ["youtube"], t: "YouTube", s: "Home, up next and search results" },
    { key: "reddit", ids: ["reddit", "linkedin"], t: "Reddit and LinkedIn", s: "Home feeds and news boxes" },
    { key: "social", ids: ["social"], t: "Threads, TikTok, Bluesky, Tumblr, Pinterest", s: "Feeds and suggested posts" },
    { key: "news", ids: ["news"], t: null, s: "Headlines and most-read lists" },
  ];
  A.groupOf = (siteId) => (A.SITE_GROUPS.find((g) => g.ids.includes(siteId)) || {}).key || null;
  A.siteGroupOff = (s, site) => !!(site && A.groupOf(site.id) && (s.sitesOff || []).includes(A.groupOf(site.id)));

  // For the popup and the manifest builder.
  A.NEWS_HOSTS = NEWS_HOSTS;

  /*
   * Sites someone added themselves (or every site, if they chose that).
   * We read headline cards and post-shaped boxes, and nothing else.
   * Places where people talk are never touched, even if added.
   */
  A.NEVER_HOSTS = [
    "mail.google.com", "chat.google.com", "messages.google.com", "outlook.live.com",
    "outlook.office.com", "outlook.office365.com", "mail.yahoo.com", "mail.proton.me",
    "web.whatsapp.com", "messenger.com", "discord.com", "slack.com", "app.slack.com",
    "teams.microsoft.com", "teams.live.com", "web.telegram.org", "signal.org",
    "mail.naver.com", "mail.daum.net", "talk.naver.com", "kakao.com", "line.me",
    "icloud.com", "zoom.us", "meet.google.com",
  ];
  A.neverHere = (hostname) => {
    const h = hostname.replace(/^www\./, "");
    return A.NEVER_HOSTS.some((d) => h === d || h.endsWith("." + d)) || /^(mail|webmail|inbox|chat|messages?)\./.test(h);
  };
  A.GENERIC_ANY = {
    id: "added",
    name: "Sites you added",
    hosts: [],
    units: [
      ...GENERIC_NEWS.units,
      // Post-shaped boxes only. Never the article you're reading (it has the
      // page's h1), and never a long one.
      { sel: "article:not(:has(h1)), div[role='article']:not(:has(h1))", maxText: 1200 },
    ],
    trending: GENERIC_NEWS.trending,
    feeds: [],
    skip: [/\/(messages?|inbox|chat|dm|direct|mail)(\/|$)/i],
  };
  A.builtInHost = (hostname) => !!A.siteFor(hostname);

  /* Sites added by the person, read back from Chrome's own permission list. */
  const EVERY = "*://*/*";
  A.originsFor = (host) => [`*://${host}/*`, `*://*.${host}/*`];
  A.addedSites = async () => {
    const api = A.api;
    if (!api || !api.permissions) return { every: false, hosts: [] };
    const named = new Set(((api.runtime.getManifest && api.runtime.getManifest().content_scripts) || []).flatMap((c) => c.matches || []));
    const { origins = [] } = await api.permissions.getAll();
    const hosts = new Set();
    for (const o of origins) {
      if (named.has(o) || o === EVERY) continue;
      const m = /^\*:\/\/(?:\*\.)?([^/]+)\/\*$/.exec(o);
      if (m) hosts.add(m[1]);
    }
    return { every: origins.includes(EVERY), hosts: [...hosts].sort() };
  };
  A.isAddedHere = (added, host) =>
    added.every || added.hosts.some((d) => host === d || host.endsWith("." + d));
  A.addSite = (host) => A.api.permissions.request({ origins: A.originsFor(host) });
  A.removeSite = (host) => A.api.permissions.remove({ origins: A.originsFor(host) });
  A.addEverySite = () => A.api.permissions.request({ origins: [EVERY] });
  A.removeEverySite = () => A.api.permissions.remove({ origins: [EVERY] });
})();
