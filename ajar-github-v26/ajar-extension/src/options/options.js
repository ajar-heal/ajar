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
  // v8: going back lands where you left that screen, not at the top.
  const scrolls = {};
  let restoring = false;
  const goBack = (hash) => { restoring = true; go(hash); };
  /* v8: a quiet line under a field that says what to do, instead of only
     jumping the cursor there. Goes away as soon as they type. */
  A.ask = (slot, field, msg) => {
    const was = slot.textContent;
    slot.textContent = msg;
    slot.classList.add("ask-show", "show");
    if (field) {
      field.focus();
      field.addEventListener("input", () => { slot.textContent = slot.dataset.keep ? was : ""; slot.classList.remove("ask-show", "show"); }, { once: true });
    }
  };
  /* v8: a two-tap delete that forgets the first tap after a few seconds. */
  A.twoTap = (label, again, action, cls = "btn-text del-link") => {
    let armed = 0;
    return h("button", { class: cls, onclick: async (e) => {
      const b = e.currentTarget;
      if (!armed) {
        b.textContent = again;
        armed = setTimeout(() => { armed = 0; b.textContent = label; }, 5000);
        return;
      }
      clearTimeout(armed);
      await action(b);
    } }, label);
  };
  const ARROW = "M9.5 3.5 L5 8 L9.5 12.5"; // thin chevron (Steph chose A)
  const back = (label, hash) => {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16"); svg.setAttribute("class", "back-arrow"); svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", ARROW);
    svg.append(path);
    return h("button", { class: "back", onclick: () => goBack(hash) }, svg, label);
  };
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
    app.style.maxWidth = "";
    delete app.dataset.board;
    app.classList.toggle("on-color", !!bg);
    app.classList.remove("jar-sheet", "enter", "main", "main-one", "main-two", "main-page", "name-page");
    document.body.classList.remove("paper-page");
    document.documentElement.removeAttribute("data-jar");
    document.body.style.background = "";
  };

  /* One of the chosen ribbons, behind the content. Only on the quiet,
     finished-a-step screens (welcome, on a break). */
  const ribbon = (file, keep) => {
    const el = h("div", { class: "ribbons", "aria-hidden": "true" });
    if (keep) el.dataset.keep = "1"; // Steph: keep the board's placement as it is
    fetch(A.api.runtime.getURL(`assets/${file}`)).then((r) => r.text()).then((svg) => {
      el.innerHTML = svg; // our own packaged file
      requestAnimationFrame(() => fitRibbon(el));
    });
    return el;
  };

  /* v7: at the board's proportions the ribbons sit where Steph placed them.
     If the window is short and they would touch any words or buttons, they
     move into the largest clear gap instead, still edge to edge. */
  const fitRibbon = (el) => {
    const svg = el.querySelector("svg");
    if (!svg || !el.isConnected) return;
    svg.setAttribute("viewBox", "0 0 360 740");
    // Anchored to the bottom, as on the board: when the card is shorter than
    // the board, only empty space above the ribbons is trimmed, never a ribbon.
    svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
    if (el.dataset.keep) {
      // The ribbons stay exactly where the board puts them. On a short window
      // the words move up instead, just enough to clear the ribbons.
      Object.assign(el.style, { top: "0px", bottom: "0px", display: "" });
      const hello = app.querySelector(".hello");
      if (hello) {
        hello.style.marginTop = hello.dataset.mt || hello.style.marginTop;
        hello.dataset.mt = hello.style.marginTop;
        const sb = app.getBoundingClientRect(), bb = svg.getBBox();
        const k = Math.max(sb.width / 360, sb.height / 740);
        const ribbonTop = sb.top + sb.height - 740 * k + bb.y * k;
        const over = hello.getBoundingClientRect().bottom + 14 - ribbonTop;
        if (over > 0) {
          const mt = parseFloat(getComputedStyle(hello).marginTop);
          hello.style.marginTop = `${Math.max(4, mt - over)}px`;
          // Only on very short windows: whatever the words could not give,
          const rest = Math.ceil(over - (mt - Math.max(4, mt - over)));
          // the ribbons get a touch smaller, keeping their proportions. The
          // paths run 75 units past each side, so down to 0.75 they still
          // reach both edges.
          if (rest > 0) {
            // Widen the view around the bottom centre instead of squashing.
            // Shrink around the ribbons' lowest point, so they only lose height
            // at the top and never come down onto the small print.
            const yb = bb.y + bb.height, span = bb.height * k;
            const sc = Math.max(0.75, 1 - rest / span);
            const W = 360 / sc, H = 740 / sc, vbBottom = yb + (740 - yb) / sc;
            svg.setAttribute("viewBox", `${(180 - W / 2).toFixed(1)} ${(vbBottom - H).toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}`);
            // Still no room (a very short window): leave them out rather than
            // let them cross any words.
            if (rest - span * (1 - sc) > 1) el.style.display = "none";
          }
        }
      }
      return;
    }
    Object.assign(el.style, { top: "0px", bottom: "0px", display: "" });
    const sheetBox = app.getBoundingClientRect();
    const bb = svg.getBBox();
    const k = Math.max(sheetBox.width / 360, sheetBox.height / 740);
    const offY = sheetBox.height - 740 * k;
    const band = [offY + bb.y * k - 6, offY + (bb.y + bb.height) * k + 6];
    // Words are obstacles. Filled buttons are not: a ribbon may run behind
    // one and show again below it, as on the boards.
    const boxes = [...app.querySelectorAll("h1, p, .wordmark, .back, .btn-text, .chips, .box, .drop-stage")]
      .filter((n) => !el.contains(n) && n.getClientRects().length)
      .map((n) => { const r = n.getBoundingClientRect(); return [r.top - sheetBox.top, r.bottom - sheetBox.top]; })
      .sort((a, b) => a[0] - b[0]);
    // A ribbon that ends right behind a button looks cut off (Steph). It
    // should either clear the button or carry on below it.
    const endsBehindButton = [...app.querySelectorAll(".btn, .ink-btn")].some((n) => {
      const r = n.getBoundingClientRect(); const a = r.top - sheetBox.top, b = r.bottom - sheetBox.top;
      return band[1] > a - 24 && band[1] < b + 24;
    });
    if (!endsBehindButton && !boxes.some(([a, b]) => a < band[1] && b > band[0])) return; // fits as drawn
    // Free gaps between content; take the one nearest where Steph drew it.
    const gaps = [];
    let cursor = 0;
    for (const [a, b] of boxes) { if (a > cursor) gaps.push([cursor + 10, a - 10]); cursor = Math.max(cursor, b); }
    gaps.push([cursor + 10, sheetBox.height - 10]);
    const natural = (bb.height + 8) * (sheetBox.width / 360);
    const mid = (band[0] + band[1]) / 2;
    const ok = gaps.filter(([a, b]) => b - a >= natural * 0.6 && b > band[0] - natural * 0.25)
      .sort((x, y) => Math.abs((x[0] + x[1]) / 2 - mid) - Math.abs((y[0] + y[1]) / 2 - mid));
    // No room that keeps the ribbon's shape: leave it out rather than squash it.
    if (!ok.length) { el.style.display = "none"; return; }
    const [g0, g1] = ok[0];
    // In the last gap (down to the bottom edge) the ribbon sits low, so it
    // runs behind the bottom button and shows again below it.
    const hgt = Math.min(g1 - g0, natural);
    let top = g0;
    if (g1 === gaps[gaps.length - 1][1]) {
      // Let the ribbon pass behind the last button and peek out just below it.
      const btns = [...app.querySelectorAll(".btn, .ink-btn")].map((n) => n.getBoundingClientRect().bottom - sheetBox.top).filter((b) => b > g0);
      const anchor = btns.length ? Math.min(Math.max(...btns) + 15, g1 + 10) : g1 + 10;
      top = Math.max(g0, anchor - hgt);
    }
    el.style.display = "";
    Object.assign(el.style, { top: `${top}px`, bottom: `${sheetBox.height - top - hgt}px` });
    svg.setAttribute("viewBox", `0 ${bb.y - 4} 360 ${bb.height + 8}`);
    // If it has to be trimmed, keep the loops at the top whole.
    svg.setAttribute("preserveAspectRatio", "xMidYMin slice");
  };
  // Same proportions as the phone board (360 x 740), so ribbons land where
  // they do on the board, clear of the words.
  // v7: and never taller than the window, so the main button is always in
  // view. A short window gets a narrower card with the same proportions, so
  // the ribbons still land clear of the words.
  const boardShape = () => {
    const pad = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
    const avail = innerHeight - 2 * pad;
    const w = Math.max(320, Math.min(440, Math.floor(avail * 360 / 740), innerWidth - 32));
    app.style.maxWidth = `${w}px`;
    // Very short windows: keep a readable width and let the card be shorter.
    app.style.minHeight = `${Math.min(Math.round(w * 740 / 360), Math.floor(avail))}px`;
    app.dataset.board = "1";
    app.style.setProperty("--bw", `${w}px`);
  };
  // Reshape first, then let the ribbons find their room in the new shape.
  addEventListener("resize", () => {
    if (app.dataset.board) boardShape();
    app.querySelectorAll(".ribbons").forEach(fitRibbon);
  });

  /* ---------- views ---------- */

  const views = {};

  views.welcome = async () => {
    sheet();
    boardShape();
    app.append(
      ribbon("welcome-ribbons.svg", true), // A2.4, placed as on the board
      A.wordmark(),
      h("div", { class: "hello", style: { marginTop: "calc(var(--bw, 440px) * 0.195)" } },
        h("h1", {}, "Hi. I’m Ajar."),
        h("p", { class: "lead" }, "Some things are hard to see right now. I’ll keep them from popping up while you browse in Chrome. You choose what, and for how long."),
      ),
      h("div", { class: "foot" },
        h("p", { class: "small" }, "Nothing you set up here is shared with anyone. Not even a little."),
        h("div", { style: { height: "8px" } }),
        h("button", { class: "btn btn-primary", onclick: () => go("#/name") }, "Let’s start"),
      ),
    );
  };


  /* v9: what to call you. Optional, only in this browser. */
  A.NAME_LOOK = A.NAME_LOOK || "a2";
  A.FOOT_LOOK = A.FOOT_LOOK || "a";
  const penLine = () => {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 300 10"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("class", "pen-line"); svg.setAttribute("aria-hidden", "true");
    let d = "M2 5.6"; for (let x = 12; x <= 298; x += 10) d += ` L${x} ${(5.2 + Math.sin(x * 0.05) * 0.8 + Math.sin(x * 0.17) * 0.35).toFixed(2)}`;
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); svg.append(p);
    return svg;
  };
  views.name = async (s, from) => {
    sheet();
    const fromSettings = from === "settings";
    const input = h("input", { class: "add name-in", type: "text", size: "1", maxlength: "30", placeholder: "your name", value: s.name || "", autocomplete: "given-name" });
    const done = async () => {
      const v = input.value.trim().slice(0, 30);
      await A.updateSettings((x) => { x.name = v; });
      go(fromSettings ? "#/more" : "#/modes");
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") done(); });
    // The field grows with the name, so the full stop sits right after it.
    // A long name gets smaller until it fits the line, never cut off.
    const ruler = document.createElement("canvas").getContext("2d");
    const fit = () => {
      const pe = input.parentElement; if (!pe) return;
      const text = input.value || input.placeholder;
      pe.dataset.v = text;
      pe.style.fontSize = "";
      const wrap = pe.closest(".name-write"); if (!wrap) return;
      const cs = getComputedStyle(pe);
      ruler.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const need = ruler.measureText(text).width + 16, room = wrap.clientWidth - 4;
      if (need > room) pe.style.fontSize = Math.max(24, Math.floor(parseFloat(cs.fontSize) * room / need)) + "px";
    };
    input.addEventListener("input", fit);
    requestAnimationFrame(fit); document.fonts.ready.then(fit);
    const look = A.NAME_LOOK;
    const hint = h("p", { class: "name-hint" }, "A first name or a nickname is fine.");
    const pen = h("span", { class: "name-pen" }, input, penLine());
    // a2/b2: the name appears as ink, letter by letter, as you type it.
    const ink = h("span", { class: "name-ink", "aria-hidden": "true" });
    // Hangul: every syllable and every single letter (ㄱ, ㅏ ... what shows
    // mid-typing) is in her hand, so Korean never flips fonts while typing.
    const HAND_KO = { has: (c) => /[\u3131-\u3163\uAC00-\uD7A3]/.test(c) };
    const HAND_LAT = /^[A-Za-z .,!?'’\-#:ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëìíîïñòóôõöøùúûüýÿıŃńŸ♡♥❤]$/;
    const HAND_OK = { test: (v) => [...v].every((c) => HAND_LAT.test(c) || HAND_KO.has(c)) };
    const paintInk = () => {
      const v = input.value; const was = ink.textContent;
      // Her handwriting covers a–z, A–Z, common accents, ' - and all Hangul.
      // A name with any other letter is written whole in the regular font,
      // never half in each.
      pen2.classList.toggle("plain", !HAND_OK.test(v.normalize("NFC")));
      fit();
      if (!v.startsWith(was) || v.length < was.length) { ink.replaceChildren(...[...v].map((c) => h("span", {}, c))); return; }
      for (const c of [...v.slice(was.length)]) ink.append(h("span", { class: "fresh" }, c));
    };
    const pen2 = h("span", { class: "name-pen inked" }, input, ink, penLine());
    // On the card, the ruled lines are set so the written name sits on one.
    const ruleCard = () => {
      const card = pen2.closest(".name-card"); if (!card) return;
      const probe = h("span", { style: { display: "inline-block", width: "0", height: "0", verticalAlign: "baseline" } });
      ink.append(probe);
      const y = probe.getBoundingClientRect().top - card.getBoundingClientRect().top; probe.remove();
      card.style.backgroundPosition = `0 ${Math.round(y + 3 - 54)}px`;
      // "Hi," sits on the line above, like the start of a note.
      const hi = card.querySelector(".name-card-hi"); hi.style.top = "0px";
      const p2 = h("span", { style: { display: "inline-block", width: "0", height: "0", verticalAlign: "baseline" } }); hi.append(p2);
      const hy = p2.getBoundingClientRect().top - card.getBoundingClientRect().top; p2.remove();
      hi.style.top = `${Math.round(y - 55 - hy + 1)}px`;
    };
    requestAnimationFrame(() => requestAnimationFrame(ruleCard));
    document.fonts?.ready.then(ruleCard);
    if (look === "a2" || look === "b2") { input.addEventListener("input", paintInk); paintInk(); ink.querySelectorAll(".fresh").forEach((e) => e.classList.remove("fresh")); }
    const stage = look === "a2"
      ? [h("div", { class: "name-stage name-a name-2" },
          h("p", { class: "name-ask" }, "What should I call you?"),
          h("label", { class: "name-write" }, h("span", { class: "name-hi" }, "Hi,"), pen2),
          hint)]
      : look === "b2"
        // b2: a slip of her jar paper, like a name card you fill in by hand
        ? [h("div", { class: "name-stage name-b name-2" },
            h("h1", { class: "name-q" }, "What should I call you?"),
            h("label", { class: "name-card" }, h("span", { class: "name-card-hi" }, "Hi,"), h("span", { class: "name-write" }, pen2)),
            hint)]
      : look === "old"
      ? [h("div", { class: "hello", style: { marginTop: fromSettings ? "8px" : "56px" } },
          h("h1", {}, "What should I call you?"),
          h("p", { class: "lead" }, "A first name or a nickname. It stays in Chrome, only here.")),
        h("label", { class: "name-line" }, h("span", { class: "name-hi" }, "Hi,"), h("span", { class: "name-pen" }, input, penLine()), h("span", { class: "name-hi" }, "."))]
      : look === "b"
        // b: the question, then just her pen line, centred like a card you sign
        ? [h("div", { class: "name-stage name-b" },
            h("h1", { class: "name-q" }, "What should I call you?"),
            h("label", { class: "name-write" }, pen),
            hint)]
        // a: the hello it's for, written out, the name in her hand
        : [h("div", { class: "name-stage name-a" },
            h("p", { class: "name-ask" }, "What should I call you?"),
            h("label", { class: "name-write" }, h("span", { class: "name-hi" }, "Hi,"), pen),
            hint)];
    app.classList.add("name-page");
    app.append(
      fromSettings ? back("Back", "#/more") : A.wordmark(),
      ...stage,
      h("div", { class: "foot" },
        h("button", { class: "btn btn-primary", onclick: done }, fromSettings ? "Save" : "Next"),
        fromSettings
          ? (s.name ? h("button", { class: "btn-text", onclick: async () => { await A.updateSettings((x) => { x.name = ""; }); go("#/more"); } }, "Don’t use a name") : null)
          : h("button", { class: "btn-text", onclick: () => go("#/modes") }, "Skip for now"),
      ),
    );
    setTimeout(() => input.focus(), 60);
  };

  /* v9: the main page (it replaces Settings). What's on, switched right
     here; your jar; then the quieter things in one list.
     A.MAIN_LAYOUT "one" (one column) | "two" (two columns on wide windows). */
  A.MAIN_LAYOUT = A.MAIN_LAYOUT || "page";
  let mainPaint = null;
  document.addEventListener("ajar-modes", () => { if (app.classList.contains("main") && mainPaint) mainPaint(); });
  const GREET = (name) => ((name || "").trim() ? `Hi ${name.trim()}.` : "Hi.");
  views.home = async (s) => {
    sheet();
    if (A.MAIN_LAYOUT === "page") return pageHome(s);
    const two = A.MAIN_LAYOUT === "two";
    app.classList.add("main", two ? "main-two" : "main-one");
    const brk = A.onBreak(s);
    const status = h("div", { class: "status" });
    const paint = async () => {
      const x = await A.loadSettings();
      const n = A.MODES.filter((d) => A.isModeActive(x.modes[d.id])).length;
      A.fill(status,
        A.onBreak(x) ? h("span", { class: "chip-quiet" }, "On a break")
          : n ? h("span", { class: "chip-ok" }, A.check(), "You’re covered in Chrome")
            : h("span", { class: "chip-quiet" }, "Nothing switched on yet"),
        h("button", { class: "btn-small status-break", onclick: () => go("#/break") }, A.onBreak(x) ? "Come back" : "Take a break"));
    };
    paint();
    mainPaint = paint;
    const jarRow = h("button", { class: "row jar-row", onclick: () => go("#/jar") },
      h("img", { src: A.api.runtime.getURL("assets/jar/jar-icon.svg"), alt: "", class: "jar-row-art" }),
      h("div", { style: { flex: 1 } }, h("div", { class: "t bold" }, "Your jar"), h("div", { class: "s" }, "Notes only you can read")),
      h("div", { class: "end" }, chevron()));
    const more = h("div", { class: "well list" },
      navRow("Where Ajar works", "Feeds in Chrome", null, "#/where"),
      navRow("Privacy", "What Ajar reads, and what it set aside", null, "#/privacy"),
      navRow("Your name", null, s.name ? s.name : "Not set", "#/name/settings"),
      navRow("Share Ajar", null, null, "#/share"),
    );
    const help = h("div", { class: "well" }, navRow("If today is really hard", "Talk to a real person, any time", null, "#/hard-days"));
    const head = h("div", { class: "main-head" },
      A.wordmark(),
      h("h1", {}, GREET(s.name)),
      status,
    );
    const modes = h("section", { class: "main-modes" },
      h("h2", { class: "sec" }, "What to keep away"),
      modeList(s),
    );
    const side = h("section", { class: "main-side" },
      h("div", { class: "well" }, jarRow),
      more,
      help,
      h("button", { class: "btn-text del-quiet", onclick: () => go("#/clear") }, "Start over"),
    );
    if (two) app.append(h("div", { class: "main-grid" }, h("div", { class: "main-left" }, head, side), modes));
    else app.append(head, modes, side);
  };


  /* v9 "page": the whole window is the paper, no phone-shaped card. Only what
     you came for: hello, what's on (switch right there), add, your jar,
     a break. Everything else waits behind the sun at the top. */
  const pageHome = async (s) => {
    sheet();
    app.classList.add("main", "main-page");
    const brk = A.onBreak(s);
    const active = A.MODES.filter((d) => A.isModeActive(s.modes[d.id]));
    const lead = brk ? "Ajar is taking a break. Everything shows up as usual until you’re back."
      : active.length ? "I’m keeping these out of your way."
        : "Is there anything you’d rather not run into right now?";
    const save = (id, on, card) => A.updateSettings((x) => { x.modes[id].on = on; if (on) x.modes[id].since = Date.now(); })
      .then((x) => {
        const d = A.modeById(id);
        card.classList.toggle("muted-card", !on);
        card.querySelector(".s").textContent = on ? A.subline(d, x.modes[id]) : "Off for now";
        const needs = (id === "space" && !x.modes.space.people.length) || (id === "watched" && !x.modes.watched.titles.length);
        if (on && needs) setTimeout(() => go(`#/mode/${id}`), 250); // ask who / what right away
      });
    const card = (d) => {
      const m = s.modes[d.id];
      const on = A.isModeActive(m);
      const c = h("div", { class: "mode-card big-card" + (on ? "" : " muted-card"), style: { background: d.bg } });
      c.style.setProperty("--mbg", d.bg);
      c.append(
        h("button", { class: "grow", onclick: () => go("#/mode/" + d.id) },
          A.modeIcon(d.id, d.ink),
          h("div", {}, h("div", { class: "t" }, d.title), h("div", { class: "s" }, on ? A.subline(d, m) : d.short))),
        A.toggle(`Switch ${d.title} on`, on, (v) => save(d.id, v, c)));
      return c;
    };
    const jarBtn = h("button", { class: "pill-btn", onclick: () => go("#/jar") },
      h("img", { src: A.api.runtime.getURL("assets/jar/jar-icon.svg"), alt: "" }), "Your jar");
    const breakBtn = h("button", { class: "pill-btn", onclick: () => go("#/break") }, brk ? "Come back on" : "Take a break");
    app.append(
      h("header", { class: "page-top" },
        A.wordmark(),
        h("button", { class: "sun-btn", onclick: () => go("#/more"), "aria-label": "More: privacy, where I look out, your name, help" }, sun())),
      h("div", { class: "page-hello" },
        h("h1", {}, GREET(s.name)),
        h("p", { class: "lead" }, lead)),
      active.length
        ? h("div", { class: "mode-list page-modes" }, active.map(card))
        : h("div", { class: "mode-list page-modes" }, A.MODES.map(card)),
      active.length ? h("button", { class: "page-add", onclick: () => go("#/modes") }, h("span", { class: "plus", "aria-hidden": "true" }), "Something else?") : null,
      footFor(A.FOOT_LOOK),
    );
    function footFor(look) {
      const jarArt = () => h("img", { src: A.api.runtime.getURL("assets/jar/jar-icon.svg"), alt: "", class: "foot-jar" });
      if (look === "a") // your jar as a quiet row, a break as plain words under it
        return h("div", { class: "page-foot foot-a" },
          h("button", { class: "row jar-row2", onclick: () => go("#/jar") }, jarArt(),
            h("div", { style: { flex: 1 } }, h("div", { class: "t bold" }, "Your jar"), h("div", { class: "s" }, "Notes only you can read")), chevron()),
          h("button", { class: "btn-text foot-break", onclick: () => go("#/break") }, brk ? "Come back on" : "Take a break from Ajar"));
      if (look === "c") // both in one small list, the same as the rest of Ajar
        return h("div", { class: "page-foot foot-c" },
          h("div", { class: "well list" },
            h("button", { class: "row jar-row2", onclick: () => go("#/jar") }, jarArt(),
              h("div", { style: { flex: 1 } }, h("div", { class: "t bold" }, "Your jar"), h("div", { class: "s" }, "Notes only you can read")), chevron()),
            h("button", { class: "row", onclick: () => go("#/break") },
              h("div", { style: { flex: 1 } }, h("div", { class: "t bold" }, brk ? "Come back on" : "Take a break"), h("div", { class: "s" }, brk ? "Pick up where you left off" : "Everything shows up as usual for a while")), chevron())));
      return h("div", { class: "page-foot" }, jarBtn, breakBtn);
    }
  };
  const sun = () => {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "sun"); svg.setAttribute("aria-hidden", "true");
    let d = "M12 9.2a2.8 2.8 0 1 0 0.01 0Z";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, c = Math.cos(a), si = Math.sin(a);
      d += ` M${(12 + c * 6).toFixed(2)} ${(12 + si * 6).toFixed(2)} L${(12 + c * 8.6).toFixed(2)} ${(12 + si * 8.6).toFixed(2)}`;
    }
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); svg.append(p);
    return svg;
  };
  /* The quieter things, one tap behind the sun. */
  views.more = async (s) => {
    sheet();
    app.append(
      back("Back", "#/"),
      title("More"),
      h("div", { class: "well" },
        navRow("Where Ajar works", "Feeds in Chrome", null, "#/where"),
        navRow("Privacy", "What Ajar reads, and what it set aside", null, "#/privacy"),
        navRow("Your name", null, s.name ? s.name : "Not set", "#/name/settings"),
        navRow("Share Ajar", null, null, "#/share")),
      h("div", { class: "well hard-well" }, navRow("If today is really hard", "Talk to a real person, any time", null, "#/hard-days")),
      h("button", { class: "btn-text del-quiet", onclick: () => go("#/clear") }, "Start over"),
    );
  };

  views.settings = async () => go("#/");


  /* The six modes with their switches. Used on the main page and on Your modes. */
  const modeList = (s) => {
    const save = (id, on, card) => {
      const needs = (id === "space" && !s.modes.space.people.length) || (id === "watched" && !s.modes.watched.titles.length);
      return A.updateSettings((x) => {
        x.modes[id].on = on;
        if (on) {
          x.modes[id].since = Date.now();
          if (x.modes[id].ends && x.modes[id].ends < A.today()) x.modes[id].ends = null;
        }
      }).then((x) => {
        const d = A.modeById(id);
        card.classList.toggle("muted-card", !on);
        card.querySelector(".s").textContent = on ? A.subline(d, x.modes[id]) : d.short;
        document.dispatchEvent(new CustomEvent("ajar-modes"));
        if (on && needs) setTimeout(() => go(`#/mode/${id}`), 250); // ask who / what right away
      });
    };
    return h("div", { class: "mode-list" },
      A.MODES.map((d) => {
        const m = s.modes[d.id];
        const active = A.isModeActive(m);
        const card = h("div", { class: "mode-card" + (active ? "" : " muted-card"), style: { background: d.bg } });
        card.style.setProperty("--mbg", d.bg);
        card.append(
          h("button", { class: "grow", onclick: () => go("#/mode/" + d.id), "aria-label": `${d.title} settings` },
            A.modeIcon(d.id, d.ink),
            h("div", {}, h("div", { class: "t" }, d.title), h("div", { class: "s" }, active ? A.subline(d, m) : d.short)),
          ),
          A.toggle(`Switch ${d.title} on`, active, (v) => save(d.id, v, card)),
        );
        return card;
      }),
    );
  };

  views.modes = async (s) => {
    sheet();
    app.append(
      back("Back", "#/"),
      title("Your modes"),
      h("p", { class: "lead" }, "Each one keeps different things away. You can have a few on at once."),
      modeList(s),
      h("button", { class: "btn btn-primary", style: { marginTop: "6px" }, onclick: () => go("#/") }, "Done"),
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
    const addWord = () => {
      const v = input.value.trim();
      if (!v) return A.ask(hintEl, input, EMPTY_ASK[id]);
      update((mm) => {
        const list = d.single ? [] : (mm[listKey] || []);
        for (const part of v.split(",").map((x) => x.trim()).filter(Boolean)) {
          if (!list.some((x) => x.toLowerCase() === part.toLowerCase())) list.push(part);
        }
        mm[listKey] = list;
      }).then(() => document.querySelector(".add")?.focus());
    };
    const input = h("input", {
      class: "add", type: "text", placeholder: d.listHint,
      "aria-label": d.listHint, maxlength: "80",
      onkeydown: (e) => { if (e.key === "Enter") addWord(); },
    });
    // v5: a visible field with its own Add button (v4 only took Enter, and
    // the faint placeholder was easy to miss).
    const addRow = h("div", { class: "add-row" }, input, h("button", { class: "add-btn", onclick: addWord }, "Add"));
    const PROMPTS = {
      missing: "Their name, so reminders with it don’t catch you off guard.",
      space: "Their name and their @handle. Add both, I look for each one.",
      watched: "Add each show, game or match, one at a time. Like Severance S2.",
      news: "Pick the topics above, or add your own.",
      comparing: "Pick what’s hard above, or add your own words.",
      headsdown: "Optional, just for you. Like Finals.",
    };
    const EMPTY_ASK = {
      missing: "Their name goes here.",
      space: "Their name or @handle goes here.",
      watched: "The show, game or match goes here.",
      news: "The topic goes here.",
      comparing: "The word goes here.",
      headsdown: "What you’re working on goes here.",
    };
    const needsWords = (id === "space" || id === "watched") && !items.length;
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
      }, on ? A.check() : null, p.label);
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
      A.fill(endsWell, 
        h("div", { class: "row" },
          h("div", {}, h("div", { class: "t" }, "Ends")),
          h("button", { class: "value-btn", style: { color: d.ink }, "aria-expanded": String(picking), onclick: () => { picking = !picking; drawEnds(); } },
            m.ends ? A.fmtDay(m.ends, { weekday: "short", month: "short", day: "numeric" }) : d.caughtUp ? "When I tap “I’m caught up”" : "When I say so"),
        ),
      );
      if (picking) {
        // v7: Ajar's own picker (the browser's follows the system language).
        const date = A.datePicker({ value: m.ends, min: A.today(), label: "Last day", onChange: (v) => update((mm) => { mm.ends = v; }) });
        endsWell.append(h("div", { class: "ends-pick" },
          h("div", { class: "opt" },
            h("button", { class: "btn-small" + (m.ends ? "" : " sel"), "aria-pressed": String(!m.ends), onclick: () => update((mm) => { mm.ends = null; }) }, m.ends ? null : A.check(), d.caughtUp ? "When I’m caught up" : "When I say so"),
          ),
          h("div", { class: "s note" }, "Or the last day:"),
          date,
        ));
      }
    };
    drawEnds();

    const hintEl = h("div", { class: "hint", role: "status", "data-keep": "1", style: needsWords ? { color: d.ink } : null }, needsWords ? (id === "space" ? "Add who first, so I know what to look out for." : "Add what first, so I know what to look out for.") : PROMPTS[id]);
    // v13: other words for the same thing. "US president" also offers the
    // president's name, "World Cup" offers "FIFA". Nothing is added until
    // tapped; "No thanks" puts them away for good (mm.skipRelated).
    const skip = new Set((m.skipRelated || []).map((x) => x.toLowerCase()));
    const related = A.suggestFor && ["news", "watched", "comparing"].includes(id)
      ? [...new Set(items.flatMap((w) => A.suggestFor(w, items, 6)))].filter((w) => !skip.has(w.toLowerCase())).slice(0, 8)
      : [];
    const relatedBox = related.length ? h("div", { class: "related" },
      h("div", { class: "s" }, "Posts might say it another way. Tap any to add it too."),
      h("div", { class: "chips" }, related.map((w) =>
        h("button", { class: "chip plain chip-off", onclick: () => update((mm) => {
          const list = mm[listKey] || [];
          if (!list.some((x) => x.toLowerCase() === w.toLowerCase())) list.push(w);
          mm[listKey] = list;
        }) }, "+ " + w))),
      h("button", { class: "btn-text related-skip", onclick: () => update((mm) => { mm.skipRelated = [...(mm.skipRelated || []), ...related]; }) }, "No thanks"),
    ) : null;
    const wordsBox = h("div", { class: "box" + (needsWords ? " box-ask" : "") },
      h("div", { class: "k" }, d.listLabel),
      presetChips.length || wordChips.length ? h("div", { class: "chips" }, presetChips, wordChips) : null,
      relatedBox,
      d.single && items.length ? null : addRow,
      hintEl,
    );

    // v13: in Missing someone, names are kept in a sentence, not shown as
    // chips with an ×. Taking a name off goes through Edit and asks first,
    // saying the name. Each person can hold other names they went by
    // (m.aka[name]). A.WHO_LOOK picks the look being compared: a / b / c.
    const keptBox = () => {
      const look = A.WHO_LOOK || "a";
      if (!A._who || A._who.hash !== location.hash) A._who = { hash: location.hash, editing: false, confirm: -1, adding: false, akaFor: null };
      const st = A._who;
      const redraw = () => render();
      const aka = (n) => ((m.aka || {})[n] || []);
      const nm = (n) => h("b", { class: "who-name" }, n);
      const joinWith = (xs, last, wrap = nm) => xs.flatMap((x, i) => [i === 0 ? null : i === xs.length - 1 ? last : ", ", wrap(x)]).filter((x) => x !== null);
      const hasNames = items.length > 0;
      if (!hasNames) { st.editing = false; st.confirm = -1; st.akaFor = null; }
      if (st.akaFor && !items.includes(st.akaFor)) st.akaFor = null;
      const BTN = id === "space" ? { a: "Okay", b: "Okay", c: "Okay" } : { a: "Keep in mind", b: "Remember", c: "Okay" };
      // Same shape in both modes; only the words differ.
      const W = id === "space" ? {
        head: "Who you’re giving space", ask: "Who are you giving space?",
        hint: "Their name, and their @handle if they have one. Their posts won’t pop up in your feeds.",
        akaAsk: (n) => `Does ${n} go by anything else? Like their @handle or a nickname.`,
        off: (n) => `Take ${n}’s name off? Their posts can show up again.`,
        line: "Posts from or about ", end: " won’t pop up in your feeds.",
        small: () => "Posts from or about them won’t pop up in your feeds.",
      } : {
        head: "Who you’re missing", ask: "Who are you missing?",
        hint: "Just their name is fine. Birthday reminders, memories and suggestions with it won’t catch you off guard.",
        akaAsk: (n) => `Did ${n} go by any other names? Like Grandma, a nickname or their full name.`,
        off: (n) => `Take ${n}’s name off? Reminders and memories with it can show up again.`,
        line: "Birthday reminders, memories and suggestions with ", end: " won’t catch you off guard.",
        small: (k) => k > 1 ? "Birthday reminders, memories and suggestions with their names won’t catch you off guard." : "Birthday reminders, memories and suggestions with their name won’t catch you off guard.",
      };
      const addPerson = () => {
        const v = input.value.trim();
        if (!v) return A.ask(hintEl2, input, "Their name goes here.");
        const fresh = v.split(",").map((x) => x.trim()).filter((x) => x && !items.some((y) => y.toLowerCase() === x.toLowerCase()));
        st.adding = false;
        st.akaFor = fresh.length === 1 ? fresh[0] : null;
        update((mm) => {
          for (const x of fresh) mm.people.push(x);
        }).then(() => document.querySelector(".aka-in")?.focus());
      };
      const input = h("input", { class: "add", type: "text", placeholder: "Their name", "aria-label": "Their name", maxlength: "80",
        onkeydown: (e) => { if (e.key === "Enter") addPerson(); } });
      if (!hasNames) setTimeout(() => input.focus(), 50);
      const hintEl2 = h("div", { class: "hint", role: "status", "data-keep": "1" }, W.hint);
      const keepRow = h("div", { class: "add-row" }, input, h("button", { class: "add-btn", onclick: addPerson }, BTN[look]));

      // Other names for one person: shown once right after adding them, and
      // from Edit any time after.
      const akaPanel = (n, fromEdit) => {
        const list = aka(n);
        const akaIn = h("input", { class: "add aka-in", type: "text", placeholder: "Another name", "aria-label": `Another name for ${n}`, maxlength: "80" });
        const ask = h("div", { class: "hint", role: "status" }, "");
        const save = () => {
          const v = akaIn.value.trim();
          if (!v) return A.ask(ask, akaIn, "The other name goes here.");
          update((mm) => {
            mm.aka = mm.aka || {};
            const cur = mm.aka[n] || [];
            for (const x of v.split(",").map((y) => y.trim()).filter(Boolean)) {
              if (x.toLowerCase() !== n.toLowerCase() && !cur.some((y) => y.toLowerCase() === x.toLowerCase())) cur.push(x);
            }
            mm.aka[n] = cur;
          }).then(() => document.querySelector(".aka-in")?.focus());
        };
        akaIn.onkeydown = (e) => { if (e.key === "Enter") save(); };
        return h("div", { class: "who-aka" },
          h("p", { class: "who-aka-q" }, list.length ? `Other names for ${n}` : W.akaAsk(n)),
          list.length ? h("div", { class: "who-aka-list" }, list.map((x, j) => h("div", { class: "who-edit-row who-aka-row" },
            h("span", {}, x),
            fromEdit ? h("button", { class: "value-btn", style: { color: "var(--ink-3)" }, onclick: () => update((mm) => { mm.aka[n].splice(j, 1); }) }, "Take off") : null,
          ))) : null,
          h("div", { class: "add-row" }, akaIn, h("button", { class: "add-btn", onclick: save }, BTN[look])),
          ask,
          h("button", { class: "who-more", style: { color: d.ink }, onclick: () => { st.akaFor = null; redraw(); } }, list.length ? "That’s all" : "Not now"),
        );
      };

      const head = h("div", { class: "who-head" },
        h("div", { class: "k" }, hasNames ? W.head : W.ask),
        hasNames ? h("button", { class: "who-edit", style: { color: d.ink }, onclick: () => { st.editing = !st.editing; st.confirm = -1; st.adding = false; st.akaFor = null; redraw(); } }, st.editing ? "Done" : "Edit") : null,
      );

      let body;
      if (!hasNames) {
        body = [keepRow, hintEl2];
      } else if (st.editing) {
        body = [h("div", { class: "who-edit-list" }, items.map((n, i) => {
          const others = aka(n);
          const row = h("div", { class: "who-edit-row" },
            h("span", {}, h("span", { class: "who-name" }, n), others.length ? h("span", { class: "who-also" }, ` also ${others.join(", ")}`) : null),
            st.confirm === i ? null : h("span", { class: "who-acts" },
              st.akaFor === n ? null : h("button", { class: "value-btn", style: { color: d.ink }, onclick: () => { st.akaFor = n; st.confirm = -1; redraw(); setTimeout(() => document.querySelector(".aka-in")?.focus(), 30); } }, "Other names"),
              h("button", { class: "value-btn", style: { color: "var(--ink-3)" }, onclick: () => { st.confirm = i; st.akaFor = null; redraw(); } }, "Take off"),
            ),
          );
          const extra = st.confirm === i
            ? h("div", { class: "who-confirm" },
                h("p", {}, W.off(n)),
                h("div", { class: "who-confirm-btns" },
                  h("button", { class: "btn-small", onclick: () => { st.confirm = -1; redraw(); } }, "Leave it"),
                  h("button", { class: "btn-small who-quiet", onclick: () => { st.confirm = -1; update((mm) => { mm[listKey].splice(i, 1); if (mm.aka) delete mm.aka[n]; }); } }, "Take it off"),
                ),
              )
            : st.akaFor === n ? akaPanel(n, true) : null;
          return extra ? h("div", { class: "who-confirm-wrap" }, row, extra) : row;
        }))];
      } else {
        const names = (n) => joinWith([n, ...aka(n)], " or ");
        const lines = look === "a"
          ? [h("p", { class: "who-line" }, W.line, ...joinWith(items.flatMap((n) => [n, ...aka(n)]), " or "), W.end)] // one sentence, not one per person (Steph)
          : look === "b"
            ? [h("div", { class: "who-names" }, items.map((n) => h("div", { class: "who-plain" }, n, aka(n).length ? h("span", { class: "who-also" }, ` also ${aka(n).join(", ")}`) : null))),
               h("p", { class: "who-line who-small" }, W.small(items.length))]
            : [h("p", { class: "who-line" }, W.line, ...joinWith(items, " and ", (n) => h("span", {}, nm(n), aka(n).length ? ` (${aka(n).join(", ")})` : "")), W.end)];
        body = [h("div", { class: "who-lines" }, lines),
          st.akaFor ? akaPanel(st.akaFor, false)
            : st.adding ? keepRow
            : h("button", { class: "who-more", style: { color: d.ink }, onclick: () => { st.adding = true; redraw(); setTimeout(() => document.querySelector(".add")?.focus(), 30); } }, "Someone else")];
      }
      return h("div", { class: "box who-box" + (id === "space" && !hasNames ? " box-ask" : "") }, head, ...body);
    };

    if (needsWords || location.hash.endsWith("/add")) setTimeout(() => input.focus(), 50);
    app.append(
      back("Your modes", "#/modes"),
      title(d.title, A.modeIcon(id, d.ink)),
      h("p", { class: "lead" }, d.blurb),
      id === "missing" || id === "space" ? keptBox() : wordsBox,
      id === "missing"
        ? h("div", { class: "well" }, navRow("Days to keep",
            (m.days || []).length ? m.days.map((x) => x.name).slice(0, 2).join(", ") + (m.days.length > 2 ? "…" : "") : "Birthdays and anniversaries, the way you want them",
            null, "#/days"))
        : null,
      d.keep.length ? h("div", { class: "label" }, "Keep these away") : null,
      h("div", { class: "well" }, keepRows, alwaysRow),
      endsWell,
      h("div", { class: "foot" },
        d.note ? h("p", { class: "note", style: { margin: 0 } }, d.note) : null,
        active
          ? (d.caughtUp && items.length
              ? h("button", { class: "btn", style: { background: "var(--paper)" }, onclick: () => go("#/caught-up") }, "I’m caught up")
              : h("button", { class: "btn", style: { background: "var(--paper)" }, onclick: () => update((mm) => { mm.on = false; }) }, "Switch off"))
          : h("button", { class: "btn", style: { background: A.deeper(d.bg) }, onclick: () => update((mm) => { mm.on = true; mm.since = Date.now(); if (mm.ends && mm.ends < A.today()) mm.ends = null; }) }, "Switch on"),
      ),
    );
  };

  views.where = async () => {
    sheet();
    const news = Math.floor(A.NEWS_HOSTS.length / 10) * 10;
    const s0 = await A.loadSettings();
    const groupRow = (g) => {
      const t = g.t || `About ${news} news, sport and entertainment sites`;
      const on = !(s0.sitesOff || []).includes(g.key);
      return h("div", { class: "row" },
        h("div", { class: "grow" }, h("div", { class: "t" }, t), h("div", { class: "s" }, g.s)),
        A.toggle(t, on, (next) => A.updateSettings((x) => {
          x.sitesOff = (x.sitesOff || []).filter((k) => k !== g.key);
          if (!next) x.sitesOff.push(g.key);
        })),
      );
    };
    const addedBox = h("div", { class: "where-added" });
    const paintAdded = async () => {
      let added = { every: false, hosts: [] };
      try { added = await A.addedSites(); } catch {}
      const every = A.toggle("Every site", added.every, async (on) => {
        try { on ? await A.addEverySite() : await A.removeEverySite(); } catch {}
        paintAdded();
      });
      A.fill(addedBox,
        h("h2", { class: "sec" }, "Sites you added"),
        added.hosts.length
          ? h("div", { class: "well" }, added.hosts.map((host) =>
              h("div", { class: "row" },
                h("div", { class: "grow" }, h("div", { class: "t host" }, host)),
                h("button", { class: "btn-text take-off", onclick: async () => { try { await A.removeSite(host); } catch {} paintAdded(); } }, "Take off"),
              )))
          : h("p", { class: "note added-empty" }, "None yet. On any other site, open Ajar from the toolbar and choose Look out here too."),
        h("div", { class: "well" },
          h("div", { class: "row" },
            h("div", { class: "grow" },
              h("div", { class: "t" }, "Every site"),
              h("div", { class: "s" }, added.every ? "Ajar looks at feeds and headlines anywhere in Chrome." : "Chrome will ask you once."),
            ),
            every,
          ),
        ),
      );
    };
    app.append(
      back("Back", "#/more"),
      title("Where Ajar works"),
      h("p", { class: "lead" }, "In Chrome, Ajar looks at feeds and headlines on these sites."),
      h("div", { class: "well where-groups" }, A.SITE_GROUPS.map(groupRow)),
      addedBox,
      h("div", { class: "well" }, h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "Messages and inboxes"), h("div", { class: "s" }, "Left alone everywhere. People always reach you.")))),
      h("p", { class: "note" }, "Gmail and your phone aren’t covered yet."),
    );
    paintAdded();
  };

  views.share = async () => {
    sheet();
    boardShape();
    const LINK = A.SHARE_URL;
    const text = h("textarea", { class: "share-text", rows: "4", maxlength: "500", "aria-label": "What gets sent" });
    text.value = LINK
      ? `I’ve been using Ajar. It keeps the stuff you’re not ready for from popping up. Thought you might like it: ${LINK}`
      : "I’ve been using Ajar. It keeps the stuff you’re not ready for from popping up. Thought you might like it.";
    const grow = () => { text.style.height = "auto"; text.style.height = text.scrollHeight + "px"; };
    text.addEventListener("input", grow);
    const status = h("div", { class: "small share-status", role: "status" });
    const say = (msg) => { status.textContent = msg; status.classList.remove("show"); void status.offsetWidth; status.classList.add("show"); };
    const copy = async (str, msg) => {
      try { await navigator.clipboard.writeText(str); say(msg); }
      catch { text.select(); say("Select the words and copy them with Ctrl+C."); }
    };
    const share = async () => {
      const words = text.value.trim();
      if (!words) return A.ask(status, text, "Write a few words to send first.");
      if (navigator.share) {
        try { await navigator.share({ text: words }); return say("Sent. Thank you for passing it on."); }
        catch (e) { if (e && e.name === "AbortError") return; }
      }
      copy(words, "Copied. Paste it wherever you talk to them.");
    };
    app.append(
      ribbon("share-ribbons.svg"), // A2.4, "Share Ajar"
      back("Back", "#/more"),
      title("Share Ajar"),
      h("p", { class: "lead" }, "Know someone who could use a little quiet? Nothing about you goes with it."),
      h("div", { class: "box share-box" }, h("div", { class: "k" }, "What gets sent"), text),
      h("p", { class: "small", style: { color: "var(--ink-2)" } }, "You can change the words before you send."),
      h("div", { class: "foot", style: { gap: "6px" } },
        status,
        h("button", { class: "btn btn-primary", onclick: share }, "Share"),
        LINK ? h("button", { class: "btn-text", onclick: () => copy(LINK, "Link copied.") }, "Copy link") : null,
      ),
    );
    requestAnimationFrame(grow);
  };

  views.privacy = async () => {
    sheet();
    app.append(
      back("Back", "#/more"),
      title("Privacy"),
      h("div", { class: "well" },
        h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "What Ajar reads"), h("div", { class: "s" }, "Feeds and headlines on the sites in Where Ajar works, and on sites you add. Never messages, inboxes or chats."))),
        h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "Where it’s kept"), h("div", { class: "s" }, "Only in Chrome. Ajar has no servers, no account and no analytics, so nothing you set up or write is sent anywhere."))),
        navRow("Kept aside", "Things I held back, by day", null, "#/kept"),
        h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "Notes and photos"), h("div", { class: "s" }, "Your jar and the photos for days you keep. Kept only in Chrome."))),
        navRow("Privacy policy", "The full details, in plain words", null, "#/policy"),
      ),
    );
  };

  /* The privacy policy, the same text as PRIVACY.md in the repository. */
  views.policy = async () => {
    sheet();
    const P = (t) => h("p", { class: "policy-p" }, t);
    const H = (t) => h("h2", { class: "policy-h" }, t);
    const L = (items) => h("ul", { class: "policy-ul" }, items.map((t) => h("li", {}, t)));
    app.append(
      back("Privacy", "#/privacy"),
      title("Privacy policy"),
      h("p", { class: "note policy-date" }, "Last updated 16 December 2026 · Ajar for Chrome 0.12.0 and later"),
      h("div", { class: "policy" },
        H("In short"),
        P("Ajar has no servers, no accounts and no analytics. Everything you set up or write in Ajar is stored in Chrome’s own extension storage and is never sent to us or to anyone else. We can’t see it, and we have no way to collect it."),
        H("What Ajar stores"),
        L([
          "Your settings: the modes you switch on, the names, words and titles you add, end dates, breaks, paused sites, and your first name if you give one. Kept until you change or delete them.",
          "Notes in your jar and photos you add for days you keep. Kept until you delete them.",
          "Kept aside: a short piece of text (up to 280 characters), the page address and the date for each item Ajar held back. Deleted automatically after 60 days.",
        ]),
        P("All of it stays in Chrome. There’s no sync, so Ajar in Chrome and Ajar on your phone each keep their own."),
        H("What Ajar reads on web pages"),
        P("On the sites in Where Ajar works, and on sites you add, Ajar reads the text of feed items and headlines as they appear, to compare them with the words for your switched-on modes. This happens inside the page, in Chrome. The text isn’t stored unless an item is held back, and it’s never sent anywhere."),
        P("Messages, inboxes and chats are skipped, even on sites you add."),
        H("What Ajar never does"),
        L([
          "Send your data to a server. Ajar makes no network requests of its own.",
          "Use analytics, tracking, advertising or crash reporting.",
          "Sell, share or transfer your data to anyone.",
          "Ask you to make an account or sign in.",
          "Load or run code from the internet.",
        ]),
        H("Permissions"),
        L([
          "Storage: to save your settings, jar and Kept aside in Chrome.",
          "The listed sites: to read and hide feed items on them.",
          "Active tab and scripting: so the toolbar popup knows which site you’re on, and can start Ajar on a site right after you add it.",
          "Other sites, only if you choose Look out here too or Every site. You can take this back any time in Where Ajar works or in Chrome’s extension settings.",
        ]),
        H("Deleting your data"),
        P("Choose Start over, then Delete it all, to erase everything at once. Removing Ajar from Chrome also deletes everything it stored."),
        H("Chrome Web Store"),
        P("Ajar’s use of information complies with the Chrome Web Store User Data Policy, including the Limited Use requirements. No data leaves Chrome, so none is used or transferred for any purpose."),
        H("Changes and questions"),
        P("If this policy changes, the new version will be published with a new date before the change takes effect. Questions are welcome at github.com/ajar-heal/ajar."),
      ),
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
      h("p", { class: "lead" }, "Everything I held back is here, sorted by day. Nothing opens unless you tap it, and you can close it again any time."),
      days.length
        ? h("div", { class: "well" },
            days.map((day) => h("div", { class: "row" },
              h("div", {}, h("div", { class: "t" }, A.fmtDay(day, { weekday: "long", month: "short", day: "numeric" }))),
              h("button", { class: "btn-small", onclick: () => go("#/kept/" + day) }, "Open"),
            )))
        : h("div", { class: "well" }, h("div", { class: "row" }, h("div", {}, h("div", { class: "t" }, "Nothing here yet"), h("div", { class: "s" }, "When one of your modes keeps something out of a feed, it’s filed here under that day.")))),
      h("div", { class: "foot" }, h("p", { class: "note", style: { margin: 0 } }, "I won’t remind you this page exists. No badges, no “you have things waiting.”")),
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
    const delBtn = A.twoTap("Delete this day", "Tap again to delete", async () => {
      await save((k) => { delete k[day]; });
      go("#/kept");
    });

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
      delBtn,
      h("div", { class: "foot" },
        h("button", { class: "btn", onclick: () => goBack("#/kept") }, "Close this day"),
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
        A.wordmark(),
        h("div", { class: "hello", style: { marginTop: "28px", gap: "10px" } },
          h("h1", { style: { fontSize: "34px" } }, "Ajar is taking a break."),
          h("p", { class: "lead" }, A.breakSentence(s.breakUntil)),
        ),
        h("div", { class: "chips" }, h("span", { class: "chip-quiet chip-break" }, A.breakChip(s.breakUntil))),
        h("div", { class: "foot" }, h("button", { class: "btn", onclick: () => set(0) }, "Turn back on now")),
      );
      return;
    }
    app.append(back("Back", "#/"));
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
    const draw = () => A.fill(list, ...choices.map((c, i) =>
      h("button", { class: "pick", role: "radio", "aria-checked": String(i === picked), onclick: () => { picked = i; draw(); } },
        tickBox(i === picked),
        h("div", {}, h("div", { class: "t", style: { fontSize: "15px", fontWeight: 500 } }, c.t), c.s ? h("div", { class: "s", style: { fontSize: "13px", color: "var(--ink-3)", marginTop: "2px" } }, c.s) : null),
      )));
    draw();
    app.append(
      title("Take a break from Ajar"),
      h("p", { class: "lead" }, "Everything shows up as usual. Nothing you set up is lost, and I won’t nag you to come back."),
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
        h("button", { class: "btn", style: { background: A.deeper(d.bg) }, onclick: () => goBack("#/mode/watched") }, "Done"),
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
      back("Back", "#/more"),
      title("If today is really hard"),
      h("p", { class: "lead" }, "If it’s too much right now, you can talk to someone. These lines are free, and the people on them are there for this."),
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
        const btn = e.currentTarget; // gone after the await below
        if (!armed) { armed = true; btn.textContent = again; return; }
        await action();
        btn.textContent = "Done";
      } }, label);
    };
    app.append(
      back("Back", "#/"),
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
        h("div", { class: "t", style: { fontSize: "15px", fontWeight: 600 } }, "Delete what Ajar saved in Chrome"),
        h("div", { class: "danger-note" }, "Kept aside, the notes in your jar, the days you keep and their photos, your names and titles, and your modes. Ajar starts fresh."),
        twoStep("Delete it all", "Tap again to delete it all", async () => {
          await A.api.storage.local.clear();
        }),
      ),
    );
  };

  const jar = A.jarViews({ app, go, goBack, back, sheet, ribbon, boardShape, render: () => render() });
  const days = A.daysViews({ app, go, goBack, back, sheet, title, boardShape, render: () => render() });

  /* ---------- router ---------- */

  let renderToken = 0;
  const render = async () => {
    const token = ++renderToken;
    const s = await A.loadSettings();
    if (token !== renderToken) return;
    const [, a, b, c, e4] = (location.hash || "#/").split("/");
    const focus = document.activeElement && document.activeElement.className;
    const sameScreen = location.hash === lastHash, y = scrollY;
    if (!a) await views.home(s);
    else if (a === "caught-up") await views["caught-up"](s, b);
    else if (a === "mode") await views.mode(s, b);
    else if (a === "name") await views.name(s, b);
    else if (a === "jar") {
      if (!b) await jar.list(s);
      else if (b === "new") await jar.write(s, null, c ? decodeURIComponent(c) : null);
      else if (b === "edit" && c) await jar.write(s, c);
      else if (b === "in" && c) await jar.dropIn(s, c);
      else if (b === "note" && c) await jar.read(s, c);
      else go("#/jar");
    }
    else if (a === "days") {
      if (!b) await days.list(s);
      else if (b === "add") await days.edit(s);
      else if (b === "edit" && c) await days.edit(s, c);
      else if (b === "photos" && c) await days.photos(s, c, e4 === "new");
      else if (b === "today" && c) await days.today(s, c);
      else if (b === "see" && c) await days.see(s, c);
      else go("#/days");
    }
    else if (a === "kept" && b) await views.day(s, b);
    else if (views[a]) await views[a](s);
    else await views.home(s);
    if (focus === "add") document.querySelector(".add")?.focus({ preventScroll: true });
    if (sameScreen) scrollTo(0, y);
    // A soft fade-and-rise when you move to another screen (not when the
    // same screen redraws after a change, which would flicker).
    if (location.hash !== lastHash && !(a === "jar" && b === "in")) {
      app.classList.remove("enter"); void app.offsetWidth; app.classList.add("enter");
    }
    lastHash = location.hash;
  };
  let lastHash = null;

  addEventListener("hashchange", async (e) => {
    const from = new URL(e.oldURL).hash || "#/";
    scrolls[from] = scrollY;
    const back = restoring;
    restoring = false;
    scrollTo(0, 0);
    await render();
    if (back && scrolls[location.hash || "#/"]) scrollTo(0, scrolls[location.hash || "#/"]);
  });
  render();
})();
