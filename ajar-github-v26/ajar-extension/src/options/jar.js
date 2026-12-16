/*
 * The jar: little notes, only for you (Steph's "Coming back" boards, v3.21).
 *
 *   #/jar              Your jar
 *   #/jar/new          A note for ...
 *   #/jar/edit/<id>    Edit a note
 *   #/jar/in/<id>      The note folds, drops in: "It's in the jar."
 *   #/jar/note/<id>    Reading a note
 *
 * Notes live in this browser's storage only:
 *   jar: [ { id, title, body, to: { kind: "me" | "person", name }, showOn: "MM-DD" | null, created } ]
 */
(function () {
  const A = self.Ajar;
  const { h } = A;

  const JAR_BG = "#F8F1E7"; // v7: a touch lighter than the boards' #F6EEE2 (Steph)
  A.JAR_LOOK = A.JAR_LOOK || "f"; // Steph chose F: whitish beige surround, soft outline and shadow
  const asset = (p) => A.api.runtime.getURL(`assets/${p}`);

  A.loadJar = async () => (await A.api.storage.local.get("jar")).jar || [];
  A.saveJar = (jar) => A.api.storage.local.set({ jar });

  /* Which drawing of the jar, by how full it is. No numbers shown anywhere. */
  /* One slip per note (Steph). Her own two slips from her final jar drawing
     (/mnt/project-files/ajar-screens/jar-assets, slip-1 and slip-2), alternating, dropped one at a time into
     her jar by a gravity sim (assets/jar/pile-sim.py.txt): [shape, x, y,
     scale, rotation, flipped], lowest first. Past the last spot the jar
     just stays full. */
  const PILE = [["p",252.8,291.5,0.571,4.4,1],["b",190.8,285.2,0.57,46.5,1],["p",316.5,283.2,0.604,26.2,1],["b",142.2,274.5,0.621,48.7,1],["p",284.8,268.2,0.58,17.8,0],["b",104.5,261.0,0.568,-2.3,0],["p",220.8,254.2,0.637,4.1,0],["b",326.5,245.8,0.556,-11.4,1],["p",128.0,246.5,0.588,38.0,0],["b",75.5,247.8,0.56,24.9,0],["p",183.8,240.0,0.562,25.2,1],["b",273.2,239.8,0.63,27.6,1],["p",106.5,228.5,0.559,44.1,1],["b",249.2,224.5,0.582,-23.4,1],["p",326.0,223.8,0.583,-20.7,0],["b",58.8,227.8,0.598,43.0,1],["p",166.5,213.5,0.598,9.6,1],["b",92.8,204.5,0.593,-33.5,0],["p",241.2,204.5,0.584,25.2,0],["b",52.8,193.0,0.592,36.9,0],["p",341.8,193.2,0.635,-24.5,1],["b",201.8,183.8,0.617,-29.3,1],["p",116.5,195.2,0.569,-1.3,0],["b",61.0,168.8,0.575,40.4,0],["p",288.0,176.8,0.566,18.4,0],["b",154.0,172.5,0.578,-15.4,0],["p",253.2,170.8,0.563,40.5,1],["b",198.8,168.2,0.599,39.5,1],["p",122.5,152.0,0.597,26.6,1],["b",157.5,164.8,0.555,35.4,1],["p",317.2,145.5,0.598,23.7,0],["b",69.8,145.5,0.593,-7.8,0],["p",243.0,144.0,0.59,22.1,0],["b",99.2,129.8,0.569,17.1,0],["p",205.0,133.5,0.598,35.1,1],["b",305.2,119.0,0.592,40.8,0],["p",162.2,127.0,0.572,-24.2,1],["b",350.2,157.8,0.589,20.1,1]];
  const SLIP = { b: { file: "jar/slip-boat.png", w: 209, h: 139 }, p: { file: "jar/slip-plane.png", w: 276, h: 144 } };
  const dataUrl = (file) => fetch(asset(file)).then((r) => r.blob()).then((b) => new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }));
  const jarParts = Promise.all([fetch(asset("jar/empty.svg")).then((r) => r.text()), dataUrl(SLIP.b.file), dataUrl(SLIP.p.file)])
    .then(([j, b, p]) => ({ jar: j.match(/ d="([^"]+)"/)[1], href: { b, p } }));
  A.jarSrc = async (n) => {
    const { jar, href } = await jarParts;
    // Sprites are 2 px per jar unit.
    const defs = Object.entries(SLIP).map(([k, s]) => `<image id="${k}" href="${href[k]}" width="${s.w / 2}" height="${s.h / 2}"/>`).join("");
    const slips = PILE.slice(0, Math.max(0, n)).map(([k, x, y, sc, r, f]) =>
      `<use href="#${k}" transform="translate(${x} ${y}) rotate(${-r}) scale(${f ? -sc : sc} ${sc}) translate(${-SLIP[k].w / 4} ${-SLIP[k].h / 4})"/>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 411 371"><defs>${defs}</defs>${slips}<path fill="#432C22" fill-rule="evenodd" d="${jar}"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };
  const jarImg = (n, cls) => { const el = h("img", { class: cls, alt: "" }); A.jarSrc(n).then((src) => { el.src = src; }); return el; };

  /* Steph's chosen button: a hand-drawn ink outline (Jar boards, option A). */
  A.inkButton = (label, onclick, { width = "100%" } = {}) => {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 316 52");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", "M7 4.5 Q158.0 1.2 310 3.6 Q313.4 26.0 311 48.8 Q158.0 52.6 5.5 48 Q2.4 26.0 7 4.5 Z");
    p.setAttribute("fill", "#FFFDF9");
    p.setAttribute("stroke", "#432C22");
    p.setAttribute("stroke-width", "1.8");
    p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("vector-effect", "non-scaling-stroke");
    svg.appendChild(p);
    return h("button", { class: "ink-btn", style: { width }, onclick }, svg, h("span", {}, label));
  };

  const img = (file, cls, alt = "") => h("img", { src: asset(file), class: cls, alt });

  const personColor = (s, name) => {
    if (!name) return { ink: "var(--ink-2)", bg: "#EFE2CE" };
    // Everyone a note is for gets the "Missing someone" lavender, as on the boards.
    const d = A.modeById("missing");
    return { ink: d.ink, bg: d.bg };
  };

  const firstLine = (t) => (t || "").split("\n")[0];
  const fmtCreated = (ts) => {
    if (A.today(ts) === A.today()) return "Today";
    return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };
  const fmtMD = (md) => new Date(`2000-${md}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });

  A.jarViews = ({ app, go, goBack, back, sheet, ribbon, boardShape, render }) => {
    const views = {};

    const jarSheet = () => {
      sheet(JAR_BG);
      app.classList.add("jar-sheet");
      // v7: the jar screens stand apart from the page (see options.css).
      document.documentElement.setAttribute("data-jar", A.JAR_LOOK || "a");
    };

    const sprig = () => h("div", { class: "sprig-pin" }, h("img", { class: "jar-deco deco-sprig", src: asset("jar/flowers/fmn-sprig.png"), alt: "" }));
    views.list = async (s) => {
      jarSheet();
      const jar = (await A.loadJar()).slice().sort((a, b) => b.created - a.created);
      app.append(
        back("Back", "#/"),
        h("div", { class: "title" }, jarImg(jar.length, "title-jar"), h("h1", {}, "Your jar")),
        h("p", { class: "lead" }, "Little notes, only for you. They stay in Chrome, and nobody else can read them."),
        jar.length
          ? h("div", { class: "slips" }, jar.map((n, i) =>
              h("button", { class: "slip", style: { transform: `rotate(${[0.35, -0.3, 0.2, -0.4][i % 4]}deg)` }, onclick: () => go(`#/jar/note/${n.id}`) },
                h("span", { class: "slip-title" }, n.title || firstLine(n.body) || "A note"),
                h("span", { class: "slip-meta" }, h("b", {}, fmtCreated(n.created)), " ", n.title ? firstLine(n.body) : n.body.split("\n").slice(1).join(" ")),
              )))
          : [h("p", { class: "note" }, "Nothing in here yet. Whenever there’s something you want to say, it can go here.")],
        sprig(),
        h("div", { class: "foot" }, A.inkButton("New note", () => go("#/jar/new"))),
        // v7: a small bunch of forget-me-nots, only on the jar's own list.
        // Standing on the New note button, wherever it is.
      );
    };

    views.write = async (s, editId, presetTo) => {
      jarSheet();
      const jar = await A.loadJar();
      const existing = editId ? jar.find((n) => n.id === editId) : null;
      const people = [...new Set(s.modes.missing.people)];
      let to = existing ? existing.to : presetTo ? { kind: "person", name: presetTo } : people.length ? { kind: "person", name: people[0] } : { kind: "me" };
      let showOn = existing ? existing.showOn : null;
      let other = to.kind === "person" && !people.includes(to.name) ? to.name : "";

      const heading = h("h1", {});
      const setHeading = () => (heading.textContent = to.kind === "person" && to.name ? `A note for ${to.name}` : "A note, just for you");
      setHeading();

      const chips = h("div", { class: "chips" });
      const otherInput = h("input", { class: "add other", type: "text", placeholder: "Their name", value: other, maxlength: "40", "aria-label": "Who it’s for",
        oninput: (e) => { other = e.currentTarget.value.trim(); to = { kind: "person", name: other }; setHeading(); } });
      const drawChips = () => {
        const chip = (label, sel, onclick) => {
          const c = sel && to.kind === "person" ? personColor(s, to.name) : null;
          return h("button", { class: "chip plain who" + (sel ? " sel" : ""), style: { background: sel ? (c ? c.bg : "#E0D8EB") : "#EFE2CE" }, "aria-pressed": String(sel), onclick },
            sel ? A.check() : null, label);
        };
        const isOther = to.kind === "person" && !people.includes(to.name);
        A.fill(chips, 
          chip("Just me", to.kind === "me", () => { to = { kind: "me" }; setHeading(); drawChips(); }),
          ...people.map((p) => chip(p, to.kind === "person" && to.name === p, () => { to = { kind: "person", name: p }; setHeading(); drawChips(); })),
          chip("Someone else", isOther, () => { to = { kind: "person", name: other }; setHeading(); drawChips(); setTimeout(() => otherInput.focus(), 0); }),
        );
        if (isOther) chips.append(otherInput);
      };
      drawChips();

      const titleIn = h("input", { class: "page-title", type: "text", placeholder: "Title (optional)", value: existing ? existing.title : "", maxlength: "80", "aria-label": "Title (optional)" });
      const body = h("textarea", { class: "page-body", rows: "6", "aria-label": "Your note", placeholder: "" });
      body.value = existing ? existing.body : "";
      const grow = () => { body.style.height = "auto"; body.style.height = Math.max(132, Math.ceil(body.scrollHeight / 22) * 22) + "px"; };
      body.addEventListener("input", grow);
      const askLine = h("p", { class: "ask-line", role: "status" });
      const page = h("div", { class: "page" }, h("span", { class: "holes", "aria-hidden": "true" }), titleIn, body);

      // "Show it to me on a day I keep" with Steph's box and tick.
      const dayWell = h("div", { class: "day-well" });
      const drawDay = () => {
        const on = !!showOn;
        const who = to.kind === "person" && to.name ? `${to.name}’s birthday` : "a birthday or an anniversary";
        A.fill(dayWell, 
          h("button", { class: "pick", role: "checkbox", "aria-checked": String(on), onclick: () => { showOn = on ? null : (showOn || A.today().slice(5)); drawDay(); } },
            h("span", { class: "tickbox", "aria-hidden": "true" }, h("img", { src: "../../assets/box.svg", alt: "", class: "tb-box" }), on ? h("img", { src: "../../assets/tick.svg", alt: "", class: "tb-tick" }) : null),
            h("div", {},
              h("div", { class: "t", style: { fontSize: "15px", fontWeight: 500 } }, "Show it to me on a day I keep"),
              h("div", { class: "s", style: { fontSize: "13px", color: "var(--ink-3)", marginTop: "2px" } }, on ? "Every year, on the day you pick." : `Like ${who}. Leave it empty to just keep it in the jar.`),
            ),
          ),
          on ? h("div", { class: "day-date" }, A.datePicker({ value: showOn, yearly: true, label: "Which day", suffix: ", every year", onChange: (v) => { showOn = v; drawDay(); } })) : null,
        );
      };
      drawDay();

      const save = async () => {
        const text = body.value.trim();
        if (!text && !titleIn.value.trim()) return A.ask(askLine, body, "Write a few words first. Even one is enough.");
        if (to.kind === "person" && !to.name) to = { kind: "me" };
        const list = await A.loadJar();
        let id;
        if (existing) {
          id = existing.id;
          const n = list.find((x) => x.id === id);
          Object.assign(n, { title: titleIn.value.trim(), body: text, to, showOn });
        } else {
          id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          list.push({ id, title: titleIn.value.trim(), body: text, to, showOn, created: Date.now() });
        }
        await A.saveJar(list);
        go(existing ? `#/jar/note/${id}` : `#/jar/in/${id}`);
      };

      app.append(
        back(existing ? "Your note" : "Your jar", existing ? `#/jar/note/${existing.id}` : "#/jar"),
        h("div", { class: "title" }, img("jar/note-icon.svg", "title-note"), heading),
        h("div", { class: "label" }, "Who’s it for?"),
        chips,
        page,
        askLine,
        dayWell,
        h("div", { class: "foot" }, A.inkButton(existing ? "Save" : "Put it in the jar", save)),
      );
      requestAnimationFrame(grow);
      setTimeout(() => body.focus(), 50);
    };

    /* "It's in the jar." The folded note appears over the jar, hangs for a
       beat, falls in, and settles into the pile. Then the jar gets small and
       the words come in. Steph's drawings throughout: the jar as she drew it,
       her folded slip, and the pile stages from the gravity sim. */
    views.dropIn = async (s, id) => {
      jarSheet();
      boardShape();
      const jar = await A.loadJar();
      const n = jar.find((x) => x.id === id);
      if (!n) return go("#/jar");
      const before = jar.length - 1;
      const W = 166, H = Math.round(W * 521 / 411), JH = Math.round(W * 371 / 411);
      const jarBefore = jarImg(before, "drop-jar");
      const jarAfter = jarImg(jar.length, "drop-jar");
      jarAfter.style.opacity = 0;
      // The slip that falls is the very one that lands: same shape (boat or
      // plane), same size, and it ends exactly where the pile puts it, so
      // nothing changes when the pile takes over (Steph).
      const k = W / 411, top0 = H - JH;
      const spot = PILE[Math.min(Math.max(0, before), PILE.length - 1)];
      const full = before >= PILE.length;
      const [kind, px, py, sc, rot, flip] = spot;
      const sp = SLIP[kind];
      const sw = sp.w / 2 * sc * k, sh = sp.h / 2 * sc * k;
      const slip = img(sp.file, "drop-slip");
      Object.assign(slip.style, { left: `${px * k - sw / 2}px`, top: `${top0 + py * k - sh / 2}px`, width: `${sw}px`, height: `${sh}px`, opacity: 0 });
      const flipS = flip ? " scaleX(-1)" : "";
      const at = (dx, dy, r) => `translate(${dx}px, ${dy}px) rotate(${-r}deg)${flipS}`;
      // the jar's outline drawn again on top, so the slip falls in behind the glass
      const glass = jarImg(0, "drop-jar");
      const inner = h("div", { class: "drop-inner", style: { width: `${W}px`, height: `${H}px` } }, jarBefore, slip, glass, jarAfter);
      const stage = h("div", { class: "drop-stage", style: { height: `${H}px` } }, inner);
      const words = h("div", { class: "drop-words" },
        h("h1", {}, "It’s in the jar."),
        h("p", { class: "lead" }, n.to.kind === "person" && n.to.name ? `${n.to.name}’s note is kept here, just for you. Open it again whenever you like.` : "Your note is kept here, just for you. Open it again whenever you like."),
      );
      const rib = ribbon("jar/ribbon.svg");
      const btn = A.inkButton("Back to your jar", () => go("#/jar"), { width: "230px" });
      app.append(rib, h("div", { class: "drop" }, stage, words), h("div", { class: "foot", style: { alignItems: "center" } }, btn));

      const SMALL = 84 / JH; // the board's settled jar is 84px tall
      const endH = Math.round(84 + 6);
      const finish = () => {
        jarBefore.style.opacity = 0; jarAfter.style.opacity = 1; slip.style.opacity = 0;
        inner.style.transform = `scale(${SMALL})`; stage.style.height = `${endH}px`;
      };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();

      for (const el of [words, rib, btn]) el.style.opacity = 0;
      const ease = "cubic-bezier(.33,0,.67,1)";
      const T = { appear: 450, hang: 300, fall: 620, settle: 200, shrink: 620 };
      const t1 = T.appear + T.hang, t2 = t1 + T.fall, t3 = t2 + T.settle;
      // starts above the jar's mouth, centred, tilted a little more than where it lands
      const sx = 205.5 * k - px * k, sy = 70 / 521 * H - (top0 + py * k);
      const r0 = rot + (rot > 0 ? 14 : -14);
      slip.animate([
        { opacity: 0, transform: at(sx, sy - 22, r0 + 4), offset: 0 },
        { opacity: 1, transform: at(sx, sy, r0), offset: T.appear / t2, easing: "ease-in-out" },
        { opacity: 1, transform: at(sx, sy - 2, r0 - 2), offset: t1 / t2, easing: "cubic-bezier(.5,0,.9,.6)" }, // then gravity
        { opacity: 1, transform: at(sx * 0.15, -6 * k, rot + (rot > 0 ? -3 : 3)), offset: 0.94, easing: "ease-out" }, // a small rock as it lands
        { opacity: 1, transform: at(0, 0, rot), offset: 1 },
      ], { duration: t2, fill: "forwards" });
      if (full) slip.animate([{ opacity: 1 }, { opacity: 0 }], { delay: t2, duration: T.settle, fill: "forwards" });
      // the landed slip and the new pile are drawn the same, so this swap can't be seen
      jarAfter.animate([{ opacity: 0 }, { opacity: 1 }], { delay: t2 + (full ? T.settle : 0), duration: 1, fill: "forwards" });
      slip.animate([{ opacity: 1 }, { opacity: 0 }], { delay: t2 + (full ? T.settle : 0) + 1, duration: 1, fill: "forwards" });
      // The outlines are identical, so the old pile stays underneath until the new one is fully in (no dimming mid-fade).
      jarBefore.animate([{ opacity: 1 }, { opacity: 0 }], { delay: t2 + T.settle, duration: 1, fill: "forwards" });
      inner.animate([{ transform: "scale(1)" }, { transform: `scale(${SMALL})` }], { delay: t3 + 120, duration: T.shrink, easing: ease, fill: "forwards" });
      stage.animate([{ height: `${H}px` }, { height: `${endH}px` }], { delay: t3 + 120, duration: T.shrink, easing: ease, fill: "forwards" });
      const rise = [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }];
      words.animate(rise, { delay: t3 + 380, duration: 520, easing: "ease-out", fill: "forwards" });
      rib.animate([{ opacity: 0 }, { opacity: 1 }], { delay: t3 + 420, duration: 900, easing: "ease-out", fill: "forwards" });
      const last = btn.animate(rise, { delay: t3 + 620, duration: 480, easing: "ease-out", fill: "forwards" });
      // The jar got smaller, so let the ribbon re-check its room once everything has settled.
      const refit = () => { if (app.isConnected && location.hash.startsWith("#/jar/in/")) dispatchEvent(new Event("resize")); };
      last.finished.then(() => requestAnimationFrame(refit)).catch(() => {});
      setTimeout(refit, t3 + 1250);
    };

    views.read = async (s, id) => {
      jarSheet();
      const jar = await A.loadJar();
      const n = jar.find((x) => x.id === id);
      if (!n) return go("#/jar");
      const c = n.to.kind === "person" ? personColor(s, n.to.name) : { ink: "var(--ink-2)" };
      const meta = [n.to.kind === "person" && n.to.name ? `To ${n.to.name}` : "Just for me", n.showOn ? fmtMD(n.showOn) : new Date(n.created).toLocaleDateString("en-US", { month: "long", day: "numeric" })].join(" · ");
      app.append(
        h("div", { class: "top-row" }, back("Your jar", "#/jar"), h("button", { class: "back", onclick: () => go(`#/jar/edit/${n.id}`) }, "Edit")),
        h("div", { class: "to-line", style: { color: c.ink } }, meta),
        h("div", { class: "page read" }, h("span", { class: "holes", "aria-hidden": "true" }),
          n.title ? h("div", { class: "page-title" }, n.title) : null,
          h("div", { class: "page-body" }, n.body),
        ),
        // v8: delete sits under the note, well away from the main button.
        A.twoTap("Delete this note", "Tap again. It can’t be undone.", async () => {
          await A.saveJar((await A.loadJar()).filter((x) => x.id !== n.id));
          goBack("#/jar");
        }),
        h("div", { class: "foot", style: { alignItems: "center" } },
          A.inkButton("Put it back", () => goBack("#/jar"), { width: "230px" }),
        ),
      );
    };

    return views;
  };
})();
