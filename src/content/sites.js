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
    "bbc.com", "bbc.co.uk", "cnn.com", "nytimes.com", "theguardian.com",
    "washingtonpost.com", "reuters.com", "apnews.com", "nbcnews.com",
    "cbsnews.com", "abcnews.go.com", "foxnews.com", "npr.org", "aljazeera.com",
    "news.google.com", "news.yahoo.com", "independent.co.uk", "telegraph.co.uk",
    "dailymail.co.uk", "sky.com", "usatoday.com", "politico.com",
    "bloomberg.com", "theatlantic.com", "axios.com", "time.com",
    "abc.net.au", "cbc.ca", "lemonde.fr", "spiegel.de", "elpais.com",
    "yna.co.kr", "chosun.com", "joongang.co.kr", "hani.co.kr", "news.naver.com",
    "nhk.or.jp", "scmp.com", "straitstimes.com", "theverge.com",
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
    GENERIC_NEWS,
  ];

  A.siteFor = (hostname) => {
    const h = hostname.replace(/^www\./, "").replace(/^m\./, "").replace(/^mobile\./, "");
    for (const site of A.SITES) {
      if (site.hosts.some((d) => h === d || h.endsWith("." + d))) return site;
    }
    return null;
  };

  // For the popup and the manifest builder.
  A.NEWS_HOSTS = NEWS_HOSTS;
})();
