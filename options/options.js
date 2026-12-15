/*
 * Settings, as a small hash-routed page. Mirrors the phone's "Settings · v3"
 * and "Every mode · v3" boards.
 *
 *   #/            Settings
 *   #/welcome     First open after install
 *   #/modes       Your modes
 *   #/mode/<id>   One mode
 *   #/privacy     Privacy
 *   #/kept        Kept aside (the only way back to held things)
 *   #/kept/<day>  One day, opened
 *   #/break       Take a break
 *   #/hard-days   If today is really hard
 *   #/clear       Clear things out
 */
(function () {
  const A = self.Ajar;
  const { h } = A;
  const app = document.getElementById("app");

  const chevron = () => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("width", "16");
    s.setAttribute("height", "16");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("class", "chev");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", "M9 6l6 6-6 6");
    s.appendChild(p);
    return s;
  };

  const go = (hash) => (location.hash = hash);
  const back = (label, hash) => h("button", { class: "back", onclick: () => go(hash) }, `← ${label}`);
  const title = (text, icon) => h("div", { class: "title" }, icon || null, h("h1", {}, text));
  const navRow = (t, s, end, hash) =>
    h("button", { class: "row", onclick: () => go(hash) },
      h("div", {}, h("div", { class: "t" }, t), s ? h("div", { class: "s" }, s) : null),
      h("div", { class: "end" }, end || "", chevron()),
    );

  const sheet = (bg) => {
    app.replaceChildren();
    // Native append prints null as text; skip empty slots instead.
    app.append = (...kids) => Element.prototype.append.apply(app, kids.flat().filter((k) => k != null && k !== false));
    app.style.background = bg || "";
    app.style.minHeight = "";
    app.classList.toggle("on-color", !!bg);
    document.body.style.background = "";
  };

  /* One of the chosen ribbons, behind the content. Only on the quiet,
     finished-a-step screens (welcome, on a break). */
  const ribbon = (file) => {
    const el = h("div", { class: "ribbons", "aria-hidden": "true" });
    fetch(A.api.runtime.getURL(`assets/${file}`)).then((r) => r.text()).then((svg) => {
      el.innerHTML = svg; // our own packaged file
    });
    return el;
  };
  // Same proportions as the phone board (360 x 740), so ribbons land where
  // they do on the board, clear of the words.
  const boardShape = () => {
    app.style.minHeight = `${Math.round((app.clientWidth || 440) * 740 / 360)}px`;
  };

  /* ---------- views ---------- */

  const views = {};

  views.welcome = async () => {
    sheet();
    boardShape();
    app.append(
      ribbon("welcome-ribbons.svg"), // A2.4
      h("div", { class: "wordmark" }, "ajar"),
      h("div", { class: "hello", style: { marginTop: "86px" } },
        h("h1", {}, "Hi. I’m Ajar."),
        h("p", { class: "lead" }, "I keep the things you’re not ready for from popping up in your feeds on this computer. You pick what, and for how long."),
      ),
      h("div", { class: "foot" },
        h("p", { class: "small" }, "Nothing you set up here is shared with anyone. Not even a little."),
        h("div", { style: { height: "8px" } }),
        h("button", { class: "btn btn-primary", onclick: () => go("#/modes") }, "Let’s start"),
      ),
    );
  };

  views.settings = async (s) => {
    sheet();
    const on = A.MODES.filter((d) => A.isModeActive(s.modes[d.id])).length;
    const breakRow = h("button", { class: "row", onclick: () => go("#/break") },
      h("div", {}, h("div", { class: "t bold" }, "Take a break from Ajar"), h("div", { class: "s" }, A.onBreak(s) ? (s.breakUntil === -1 ? "Paused until you turn it back on" : A.breakLabel(s.breakUntil)) : "Everything shows up normally until you’re back")),
      h("div", { class: "end" }, chevron()),
    );
    app.append(
      title("Settings"),
      h("div", { class: "well" },
        navRow("Your modes", null, on ? `${on} on` : "None on", "#/modes"),
        navRow("Privacy", null, null, "#/privacy"),
      ),
      h("div", { class: "well" }, breakRow),
      h("div", { class: "well" },
        navRow("If today is really hard", "Talk to a real person, any time", null, "#/hard-days"),
      ),
      h("button", { class: "btn-text", style: { textAlign: "left", width: "auto", alignSelf: "flex-start" }, onclick: () => go("#/clear") }, "Delete what Ajar has saved"),
    );
  };

  views.modes = async (s) => {
    sheet();
    // Update in place so the toggle can slide.
    const save = (id, on, card) =>
      A.updateSettings((x) => {
        x.modes[id].on = on;
        if (on) {
          x.modes[id].since = Date.now();
          if (x.modes[id].ends && x.modes[id].ends < A.today()) x.modes[id].ends = null;
        }
      }).then((x) => {
        const d = A.modeById(id);
        card.classList.toggle("muted-card", !on);
        card.querySelector(".s").textContent = on ? A.subline(d, x.modes[id]) : d.short;
      });
    app.append(
      back("Settings", "#/"),
      title("Your modes"),
      h("p", { class: "lead" }, "Each one keeps different things away. You can have a few on at once."),
      h("div", { class: "mode-list" },
        A.MODES.map((d) => {
          const m = s.modes[d.id];
          const active = A.isModeActive(m);
          const card = h("div", { class: "mode-card" + (active ? "" : " muted-card"), style: { background: d.bg } });
          card.append(...[

            h("button", { class: "grow", onclick: () => go("#/mode/" + d.id), "aria-label": `${d.title} settings` },
              A.modeIcon(d.id, d.ink),
              h("div", {}, h("div", { class: "t" }, d.title), h("div", { class: "s" }, active ? A.subline(d, m) : d.short)),
            ),
            A.toggle(`Switch ${d.title} on`, active, (v) => save(d.id, v, card)),
          ]);
          return card;
        }),
      ),
    );
  };

  views.mode = async (s, id) => {
    const d = A.modeById(id);
    if (!d) return go("#/modes");
    const m = s.modes[id];
    const active = A.isModeActive(m);
    sheet(d.bg);

    const update = (fn) => A.updateSettings((x) => { fn(x.modes[id]); }).then(render);

    // Words: who / what / topics
    const listKey = d.listKey;
    const items = m[listKey] || [];
    const input = h("input", {
      class: "add", type: "text", placeholder: items.length && d.single ? "" : d.listHint,
      "aria-label": d.listHint, maxlength: "80",
      onkeydown: (e) => {
        if (e.key !== "Enter") return;
        const v = e.currentTarget.value.trim();
        if (!v) return;
        update((mm) => {
          const list = d.single ? [] : (mm[listKey] || []);
          if (!list.some((x) => x.toLowerCase() === v.toLowerCase())) list.push(v);
          mm[listKey] = list;
        }).then(() => document.querySelector(".add")?.focus());
      },
    });
    const xIcon = () => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("width", "12"); svg.setAttribute("height", "12"); svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor"); svg.setAttribute("stroke-width", "2.6");
      svg.setAttribute("stroke-linecap", "round"); svg.setAttribute("aria-hidden", "true");
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", "M6 6l12 12M18 6L6 18");
      svg.appendChild(p);
      return svg;
    };

    const presetChips = (d.presetTopics || []).map((p) => {
      const on = !!m.presets[p.key];
      return h("button", {
        class: "chip plain" + (on ? "" : " chip-off"), style: on ? { background: d.bg } : null,
        "aria-pressed": String(on), onclick: () => update((mm) => { mm.presets[p.key] = !on; }),
      }, p.label);
    });
    const wordChips = items.map((w, i) =>
      h("span", { class: "chip", style: { background: d.bg } }, w,
        h("button", { class: "x", "aria-label": `Remove ${w}`, onclick: () => update((mm) => { mm[listKey].splice(i, 1); }) }, xIcon()),
      ),
    );

    // "Keep these away" rows: the value is a quiet text button, as on the boards.
    const keepRows = d.keep.map((k) => {
      const on = !!m.keep[k.key];
      return h("div", { class: "row" },
        h("div", {}, h("div", { class: "t" }, k.label)),
        h("button", { class: "value-btn", style: { color: on ? d.ink : "var(--ink-3)" }, "aria-pressed": String(on),
          onclick: () => update((mm) => { mm.keep[k.key] = !on; }) }, on ? "Keep away" : "Let through"),
      );
    });
    const alwaysRow = h("div", { class: "row" },
      h("div", {}, h("div", { class: "t" }, id === "news" ? "Official emergency alerts" : "Messages from people")),
      h("div", { class: "end", style: { color: d.ink } }, "Always come through"),
    );

    // Ends
    let picking = false;
    const endsWell = h("div", { class: "well" });
    const drawEnds = () => {
      endsWell.replaceChildren(
        h("div", { class: "row" },
          h("div", {}, h("div", { class: "t" }, "Ends")),
          h("button", { class: "value-btn", style: { color: d.ink }, "aria-expanded": String(picking), onclick: () => { picking = !picking; drawEnds(); } },
            m.ends ? A.fmtDay(m.ends, { weekday: "short", month: "short", day: "numeric" }) : d.caughtUp ? "When I tap “I’m caught up”" : "When I say so"),
        ),
      );
      if (picking) {
        const date = h("input", { type: "date", value: m.ends || "", min: A.today(), "aria-label": "Last day",
          onchange: (e) => e.currentTarget.value && update((mm) => { mm.ends = e.currentTarget.value; }) });
        endsWell.append(h("div", { class: "ends-pick" },
          h("div", { class: "opt" },
            h("button", { class: "btn-small" + (m.ends ? "" : " sel"), onclick: () => update((mm) => { mm.ends = null; }) }, d.caughtUp ? "When I’m caught up" : "When I say so"),
          ),
          h("div", { class: "s note" }, "Or the last day:"),
          date,
        ));
      }
    };
    drawEnds();

    const wordsBox = h("div", { class: "box" },
      h("div", { class: "k" }, d.listLabel),
      h("div", { class: "chips" }, presetChips, wordChips, d.single && items.length ? null : input),
    );

    app.append(
      back("Your modes", "#/modes"),
      title(d.title, A.modeIcon(id, d.ink)),
      h("p", { class: "lead" }, d.blurb),
      wordsBox,
      d.keep.length ? h("div", { class: "label" }, "Keep these away") : null,
      h("div", { class: "well" }, keepRows, alwaysRow),
      endsWell,
      h("div", { class: "foot" },
        h("p", { class: "note", style: { margin: 0 } }, d.note),
        active
          ? (d.caughtUp && items.length
              ? h("button", { class: "btn", style: { background: "var(--paper)" }, onclick: () => go("#/caught-up") }, "I’m caught up")
              : h("button", { class: "btn", style: { background: "var(--paper)" }, onclick: () => update((mm) => { mm.on = false; }) }, "Switch off"))
          : h("button", { class: "btn", style: { background: A.deeper(d.bg) }, onclick: () => update((mm) => { mm.on = true; mm.since = Date.now(); if (mm.ends && mm.ends < A.today()) mm.ends = null; }) }, "Switch on"),
      ),
    );
  };

  views.privacy = async () => {
    sheet();
    app.append(
      back("Settings", "#/"),
      title("Privacy"),
      h("div", { class: "well" },
        h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "What Ajar can see"), h("div", { class: "s" }, "Feeds on Instagram, X, Facebook, YouTube, Reddit, LinkedIn and news sites. Never messages."))),
        navRow("Kept aside", "Things we held back, by day", null, "#/kept"),
      ),
      h("p", { class: "note" }, "Everything Ajar keeps stays in this browser. We don’t have servers that store your stuff."),
    );
  };

  const loadKept = async () => (await A.api.storage.local.get("kept")).kept || {};

  views.kept = async () => {
    sheet();
    const kept = await loadKept();
    const days = Object.keys(kept).filter((d) => kept[d].length).sort().reverse();
    app.append(
      back("Privacy", "#/privacy"),
      title("Kept aside"),
      h("p", { class: "lead" }, "Everything we held back is here, sorted by day. Nothing opens unless you tap it, and you can close it again any time."),
      days.length
        ? h("div", { class: "well" },
            days.map((day) => h("div", { class: "row" },
              h("div", {}, h("div", { class: "t" }, A.fmtDay(day, { weekday: "long", month: "short", day: "numeric" }))),
              h("button", { class: "btn-small", onclick: () => go("#/kept/" + day) }, "Open"),
            )))
        : h("div", { class: "well" }, h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "Nothing here yet")))),
      h("div", { class: "foot" }, h("p", { class: "note", style: { margin: 0 } }, "We won’t remind you this page exists. No badges, no “you have things waiting.”")),
    );
  };

  views.day = async (s, day) => {
    sheet();
    const kept = await loadKept();
    const list = kept[day] || [];
    const save = async (fn) => {
      const k = await loadKept();
      fn(k);
      if (k[day] && !k[day].length) delete k[day];
      await A.api.storage.local.set({ kept: k });
    };
    const putBack = (item) => async () => {
      await A.updateSettings((x) => { if (!x.putBack.includes(item.key)) x.putBack = [...x.putBack, item.key].slice(-2000); });
      await save((k) => { k[day] = (k[day] || []).filter((i) => i.id !== item.id); });
      render();
    };
    let confirming = false;
    const delBtn = h("button", { class: "btn-text", onclick: async (e) => {
      if (!confirming) {
        confirming = true;
        e.currentTarget.textContent = "Tap again to delete";
        return;
      }
      await save((k) => { delete k[day]; });
      go("#/kept");
    } }, "Delete this day");

    app.append(
      back("Kept aside", "#/kept"),
      title(A.fmtDay(day, { weekday: "long", month: "short", day: "numeric" })),
      list.length
        ? h("div", { class: "well" },
            list.map((item) => h("div", { class: "row" },
              h("div", {},
                h("div", { class: "t" }, item.site),
                h("div", { class: "s" }, item.text.length > 140 ? item.text.slice(0, 137) + "…" : item.text),
              ),
              h("button", { class: "text-btn", onclick: putBack(item) }, "Put back"),
            )))
        : h("p", { class: "note" }, "Nothing left from this day."),
      h("p", { class: "note", style: { margin: 0 } }, "These show as text only. Put back means it shows up again the next time you come across it."),
      h("div", { class: "foot", style: { gap: "4px" } },
        h("button", { class: "btn", onclick: () => go("#/kept") }, "Close this day"),
        delBtn,
      ),
    );
  };

  views.break = async (s) => {
    sheet();
    const set = (until) => A.updateSettings((x) => { x.breakUntil = until; }).then(render);
    const morning = () => { const t = new Date(); t.setHours(24 + 6, 0, 0, 0); return t.getTime(); };
    if (A.onBreak(s)) {
      // "On a break · blue ribbon" (Taking a break · v4.1)
      boardShape();
      app.append(
        ribbon("break-ribbon.svg"),
        h("div", { class: "wordmark" }, "ajar"),
        h("div", { class: "hello", style: { marginTop: "28px", gap: "10px" } },
          h("h1", { style: { fontSize: "34px" } }, "Ajar is taking a break."),
          h("p", { class: "lead" }, A.breakSentence(s.breakUntil)),
        ),
        h("div", { class: "chips" }, h("span", { class: "chip-quiet chip-break" }, A.breakChip(s.breakUntil))),
        h("div", { class: "foot" }, h("button", { class: "btn", onclick: () => set(0) }, "Turn back on now")),
      );
      return;
    }
    app.append(back("Settings", "#/"));
    const hour = new Date(Date.now() + 36e5).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const choices = [
      { t: "For an hour", s: `Back on at ${hour}`, until: () => Date.now() + 36e5 },
      { t: "For the rest of today", s: "Back on tomorrow morning", until: morning },
      { t: "Until I turn it back on", s: null, until: () => -1 },
    ];
    let picked = 1;
    const list = h("div", { class: "well", role: "radiogroup", "aria-label": "How long" });
    // Steph's hand-drawn box and green tick (only one can be ticked).
    const tickBox = (on) => h("span", { class: "tickbox", "aria-hidden": "true" },
      h("img", { src: "../../assets/box.svg", alt: "", class: "tb-box" }),
      on ? h("img", { src: "../../assets/tick.svg", alt: "", class: "tb-tick" }) : null,
    );
    const draw = () => list.replaceChildren(...choices.map((c, i) =>
      h("button", { class: "pick", role: "radio", "aria-checked": String(i === picked), onclick: () => { picked = i; draw(); } },
        tickBox(i === picked),
        h("div", {}, h("div", { class: "t", style: { fontSize: "15px", fontWeight: 500 } }, c.t), c.s ? h("div", { class: "s", style: { fontSize: "13px", color: "var(--ink-3)", marginTop: "2px" } }, c.s) : null),
      )));
    draw();
    app.append(
      title("Take a break from Ajar"),
      h("p", { class: "lead" }, "Everything shows up the way it normally would. Your modes stay saved, and we won’t nag you to come back."),
      list,
      h("div", { class: "foot" }, h("button", { class: "btn btn-primary", onclick: () => set(choices[picked].until()) }, "Take a break")),
    );
  };

  /* "I'm caught up" for one title, then "It's all yours again." (Home board 6) */
  views["caught-up"] = async (s, which) => {
    const d = A.modeById("watched");
    const m = s.modes.watched;
    sheet(d.bg);
    if (which == null) {
      if (m.titles.length === 1) return go("#/caught-up/0");
      app.append(
        back(d.title, "#/mode/watched"),
        title("Which one are you caught up on?"),
        h("div", { class: "well" }, m.titles.map((t, i) => navRow(t, null, null, `#/caught-up/${i}`))),
      );
      return;
    }
    const i = Number(which);
    const name = m.titles[i];
    if (name == null) return go("#/mode/watched");
    // Remove it right away; "Oops" puts it back.
    const rest = m.titles.filter((_, k) => k !== i);
    await A.updateSettings((x) => { x.modes.watched.titles = rest; if (!rest.length) x.modes.watched.on = false; });
    const still = rest.length === 1 ? `${rest[0]} is still kept away.` : rest.length ? `${rest.slice(0, -1).join(", ")} and ${rest[rest.length - 1]} are still kept away.` : "";
    app.append(
      back(d.title, "#/mode/watched"),
      title(`${name} is all yours again.`),
      h("p", { class: "lead" }, `You said you’re caught up, so posts and recaps about it will show up like normal from now on. ${still}`.trim()),
      h("div", { class: "foot", style: { gap: "4px" } },
        h("button", { class: "btn", style: { background: A.deeper(d.bg) }, onclick: () => go("#/mode/watched") }, "Done"),
        h("button", { class: "btn-text", onclick: async () => {
          await A.updateSettings((x) => { const t = x.modes.watched.titles; t.splice(Math.min(i, t.length), 0, name); x.modes.watched.on = true; });
          go("#/mode/watched");
        } }, "Oops, I’m not caught up"),
      ),
    );
  };

  views["hard-days"] = async () => {
    sheet();
    app.append(
      back("Settings", "#/"),
      title("If today is really hard"),
      h("p", { class: "lead" }, "You don’t have to carry it alone. These are real people, and they’re there for exactly this."),
      h("div", { class: "well" },
        h("div", { class: "row" },
          h("div", {}, h("div", { class: "t" }, "In the US: 988 Suicide & Crisis Lifeline"), h("div", { class: "s" }, "Call or text 988 · free, any time")),
        ),
        h("a", { class: "row", href: "https://findahelpline.com", target: "_blank", rel: "noopener", style: { textDecoration: "none" } },
          h("div", {}, h("div", { class: "t" }, "Somewhere else?"), h("div", { class: "s" }, "See helplines for your country")),
          h("div", { class: "end" }, chevron()),
        ),
      ),
      h("p", { class: "note" }, "Ajar is never told whether you call. Lines come from findahelpline.com."),
    );
  };

  views.clear = async () => {
    sheet();
    const twoStep = (label, again, action) => {
      let armed = false;
      return h("button", { class: "btn" + (label === "Delete it all" ? " btn-primary" : ""), onclick: async (e) => {
        if (!armed) { armed = true; e.currentTarget.textContent = again; return; }
        await action();
        e.currentTarget.textContent = "Done";
      } }, label);
    };
    app.append(
      back("Settings", "#/"),
      title("Clear things out"),
      h("p", { class: "lead" }, "Two different things, so you get exactly what you mean."),
      h("div", { class: "box" },
        h("div", { class: "t", style: { fontSize: "15px", fontWeight: 600 } }, "Put everything back"),
        h("div", { class: "danger-note" }, "Everything in Kept aside shows up again next time you scroll past it. Nothing new pops up about it."),
        twoStep("Put everything back", "Tap again to put it all back", async () => {
          const kept = await loadKept();
          const keys = Object.values(kept).flat().map((i) => i.key);
          await A.updateSettings((x) => { x.putBack = [...new Set([...x.putBack, ...keys])].slice(-2000); });
          await A.api.storage.local.set({ kept: {} });
        }),
      ),
      h("div", { class: "box" },
        h("div", { class: "t", style: { fontSize: "15px", fontWeight: 600 } }, "Delete what Ajar saved in this browser"),
        h("div", { class: "danger-note" }, "Kept aside, your names and titles, and your modes. Ajar starts fresh."),
        twoStep("Delete it all", "Tap again to delete it all", async () => {
          await A.api.storage.local.clear();
        }),
      ),
    );
  };

  /* ---------- router ---------- */

  let renderToken = 0;
  const render = async () => {
    const token = ++renderToken;
    const s = await A.loadSettings();
    if (token !== renderToken) return;
    const [, a, b] = (location.hash || "#/").split("/");
    const focus = document.activeElement && document.activeElement.className;
    if (!a) await views.settings(s);
    else if (a === "caught-up") await views["caught-up"](s, b);
    else if (a === "mode") await views.mode(s, b);
    else if (a === "kept" && b) await views.day(s, b);
    else if (views[a]) await views[a](s);
    else await views.settings(s);
    if (focus === "add") document.querySelector(".add")?.focus();
  };

  addEventListener("hashchange", () => { render(); scrollTo(0, 0); });
  render();
})();
