/*
 * Related words, offered when someone adds a topic or a title.
 *
 * Word matching only catches the words it is given. Someone who adds
 * "US president" also wants posts that only say the president's name, and
 * someone who adds "World Cup" also wants "FIFA". So when a topic is added,
 * Ajar offers the other words in its group as boxes to tick. Nothing is added
 * unless the person ticks it.
 *
 * Each group is a set of words that usually mean the same story. Typing any
 * word in a group offers the rest. Groups that name people in office go
 * stale: each has `checked` (year-month the names were last verified).
 * Update them by hand. Keep words specific: a word that also shows up in
 * everyday posts ("house", "cup") would hide things nobody asked to hide.
 */
(function () {
  const A = (self.Ajar = self.Ajar || {});

  const G = (kind, words, checked) => ({ kind, words, checked: checked || null });

  A.RELATED = [
    /* ---------- people in office (check these) ---------- */
    G("office", ["US president", "President of the United States", "POTUS", "Donald Trump", "Trump", "White House", "Oval Office"], "2026-12"),
    G("office", ["US vice president", "Vice President of the United States", "JD Vance", "Vance"], "2026-12"),
    G("office", ["UK prime minister", "Prime Minister of the United Kingdom", "Andy Burnham", "Burnham", "Downing Street", "No 10"], "2026-12"),
    G("office", ["Japan prime minister", "Prime Minister of Japan", "Sanae Takaichi", "Takaichi"], "2026-12"),
    G("office", ["Korea president", "President of South Korea", "Lee Jae-myung", "대통령", "이재명", "대통령실"], "2026-12"),
    G("office", ["Canada prime minister", "Prime Minister of Canada", "Mark Carney", "Carney"], "2026-12"),
    G("office", ["France president", "President of France", "Emmanuel Macron", "Macron", "Élysée"], "2026-12"),
    G("office", ["Germany chancellor", "Chancellor of Germany", "Friedrich Merz", "Merz", "Bundestag"], "2026-12"),

    /* ---------- standing news topics ---------- */
    G("news", ["US politics", "Congress", "Senate", "House of Representatives", "Capitol Hill", "Democrats", "Republicans", "GOP"]),
    G("news", ["UK politics", "Westminster", "House of Commons", "Labour", "Tories", "Conservatives", "Reform UK"]),
    G("news", ["Korean politics", "국회", "여당", "야당", "국민의힘", "더불어민주당"]),
    G("news", ["Supreme Court", "SCOTUS"]),
    G("news", ["Ukraine war", "Ukraine", "Kyiv", "Kremlin", "Putin", "Zelensky"]),
    G("news", ["Gaza", "Israel", "Hamas", "Netanyahu", "IDF", "West Bank"]),
    G("news", ["climate change", "global warming", "heatwave", "wildfire", "wildfires"]),
    G("news", ["stock market", "stocks", "Wall Street", "Dow Jones", "S&P 500", "Nasdaq", "recession", "inflation"]),
    G("news", ["crypto", "cryptocurrency", "bitcoin", "ethereum", "crypto crash"]),
    G("news", ["artificial intelligence", "ChatGPT", "OpenAI", "chatbot"]),
    G("news", ["shooting", "mass shooting", "gunman", "shooter"]),
    G("news", ["earthquake", "tsunami", "aftershock"]),
    G("news", ["layoffs", "laid off", "job cuts", "redundancies"]),

    /* ---------- sport ---------- */
    G("sport", ["World Cup", "FIFA", "FIFA World Cup"]),
    G("sport", ["Premier League", "EPL", "Premiership"]),
    G("sport", ["Champions League", "UCL", "UEFA"]),
    G("sport", ["Super Bowl", "NFL", "halftime show"]),
    G("sport", ["NBA Finals", "NBA"]),
    G("sport", ["World Series", "MLB"]),
    G("sport", ["Olympics", "Olympic", "Winter Olympics", "gold medal", "IOC"]),
    G("sport", ["Formula 1", "F1", "Grand Prix"]),
    G("sport", ["Wimbledon", "US Open", "Roland Garros", "Australian Open"]),
    G("sport", ["KBO", "프로야구", "한국시리즈"]),
    G("sport", ["K League", "K리그"]),

    /* ---------- shows, films, games (spoilers) ---------- */
    G("show", ["Severance", "Lumon", "Mark Scout", "Helly R", "innies", "outies"]),
    G("show", ["Stranger Things", "Hawkins", "Upside Down", "Vecna"]),
    G("show", ["The Last of Us", "Joel and Ellie", "Ellie Williams"]),
    G("show", ["House of the Dragon", "Targaryen", "Rhaenyra", "Aegon"]),
    G("show", ["Squid Game", "오징어 게임", "Gi-hun", "Front Man"]),
    G("show", ["The White Lotus", "White Lotus"]),
    G("show", ["The Bear", "Carmy", "Sydney Adamu"]),
    G("show", ["Wednesday", "Nevermore", "Wednesday Addams"]),
    G("show", ["The Office", "Michael Scott", "Dunder Mifflin", "Jim and Pam"]),
    G("show", ["The Bachelor", "The Bachelorette", "final rose", "Bachelor Nation"]),
    G("show", ["Love Island", "Casa Amor", "recoupling"]),
    G("show", ["Survivor", "tribal council", "sole survivor"]),
    G("show", ["Marvel", "MCU", "Avengers"]),
    G("show", ["Star Wars", "Jedi", "Sith", "Lucasfilm"]),
    G("show", ["Harry Potter", "Hogwarts"]),

    /* ---------- life news (less comparing) ---------- */
    G("life", ["engagement", "got engaged", "proposal", "she said yes", "engagement ring"]),
    G("life", ["graduation", "graduated", "commencement"]),
    G("life", ["acceptance letter", "got into", "admitted to", "college decision"]),
    G("life", ["marathon", "finished my first marathon", "half marathon"]),
  ];

  const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

  /*
   * Words to offer for `text`. `have` = words already on the list (any case),
   * left out of the answer. Returns at most `max` words, in group order.
   * A group is offered when `text` is one of its words, or when one of its
   * words of two or more words sits inside `text` ("the US president" →
   * "US president").
   */
  A.suggestFor = (text, have = [], max = 8) => {
    const t = norm(text);
    if (t.length < 2) return [];
    const taken = new Set([t, ...have.map(norm)]);
    const out = [];
    for (const g of A.RELATED) {
      const hit = g.words.some((w) => {
        const n = norm(w);
        return n === t || (n.includes(" ") && (` ${t} `).includes(` ${n} `));
      });
      if (!hit) continue;
      for (const w of g.words) {
        const n = norm(w);
        if (taken.has(n)) continue;
        taken.add(n);
        out.push(w);
        if (out.length >= max) return out;
      }
    }
    return out;
  };

  /* Groups whose names were checked more than `months` ago (for upkeep). */
  A.staleRelated = (now = new Date(), months = 3) =>
    A.RELATED.filter((g) => {
      if (!g.checked) return false;
      const [y, m] = g.checked.split("-").map(Number);
      return (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m) > months;
    });
})();
