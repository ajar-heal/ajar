/*
 * Missing someone · Days to keep (Steph's "days to keep · v3" boards).
 *
 *   #/days               Days to keep
 *   #/days/add           Add a day
 *   #/days/edit/<id>     Change a day
 *   #/days/photos/<id>   Pick a few photos for that day
 *   #/days/today/<id>    On the day
 *   #/days/see/<id>      The photos you picked
 *
 * Block ambushes, not people: these days are for being with the memory,
 * in the way the person chooses. Photos are only ones they pick, kept in
 * this browser (storage key "dayPhotos": { [dayId]: [dataURL, ...] }).
 */
(function () {
  const A = self.Ajar;
  const { h } = A;
  const MAX_PHOTOS = 12;

  A.loadDayPhotos = async () => (await A.api.storage.local.get("dayPhotos")).dayPhotos || {};
  const savePhotos = (all) => A.api.storage.local.set({ dayPhotos: all });

  const tickBox = (on) => h("span", { class: "tickbox", "aria-hidden": "true" },
    h("img", { src: "../../assets/box.svg", alt: "", class: "tb-box" }),
    on ? h("img", { src: "../../assets/tick.svg", alt: "", class: "tb-tick" }) : null,
  );

  // Shrink a picked photo so a dozen fit comfortably in browser storage.
  const shrink = async (file) => {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close && bmp.close();
    return c.toDataURL("image/jpeg", 0.85);
  };

  A.daysViews = ({ app, go, goBack, back, sheet, title, render, boardShape }) => {
    const views = {};
    const D = () => A.modeById("missing");
    const update = (fn) => A.updateSettings((x) => { fn(x.modes.missing); });
    const btnDeep = (label, onclick, extra = {}) => h("button", { class: "btn", style: { background: A.deeper(D().bg) }, onclick, ...extra }, label);

    views.list = async (s) => {
      const d = D();
      sheet(d.bg);
      const days = (s.modes.missing.days || []).slice().sort((a, b) => a.md.localeCompare(b.md));
      app.append(
        back(d.title, "#/mode/missing"),
        title("Days to keep", A.modeIcon("missing", d.ink)),
        h("p", { class: "lead" }, "Some days you might want to be close to the memory instead of away from it. Pick the day and what would help on it."),
        days.length
          ? h("div", { class: "well" }, days.map((day) =>
              h("button", { class: "row", onclick: () => go(`#/days/edit/${day.id}`) },
                h("div", {}, h("div", { class: "t" }, day.name), h("div", { class: "s" }, A.fmtMDShort(day.md))),
                h("div", { class: "end", style: { color: d.ink, fontWeight: 600 } }, (A.FEELS.find((f) => f.key === day.feel) || A.FEELS[1]).short),
              )))
          : null,
        h("button", { class: "dashed-btn", onclick: () => go("#/days/add") }, "+ Add a day"),
        // v19: an empty screen gets one example, so it's clear what a day is.
        days.length ? null : h("p", { class: "days-example" },
          s.modes.missing.people[0] ? `Like ${s.modes.missing.people[0]}’s birthday, or a day you shared.` : "Like their birthday, or a day you shared."),
      );
    };

    views.edit = async (s, id) => {
      const d = D();
      sheet(d.bg);
      const m = s.modes.missing;
      const existing = id ? (m.days || []).find((x) => x.id === id) : null;
      if (id && !existing) return go("#/days");
      const people = [...new Set(m.people)];
      let feel = existing ? existing.feel : "photos";
      let who = existing ? existing.who : people[0] || null;
      const [mm0, dd0] = existing ? existing.md.split("-").map(Number) : [new Date().getMonth() + 1, new Date().getDate()];

      const nameIn = h("input", { class: "field", type: "text", maxlength: "60", "aria-label": "What’s the day",
        placeholder: people[0] ? `Like ${people[0]}’s birthday` : "Like a birthday or an anniversary", value: existing ? existing.name : "" });
      let md = `${String(mm0).padStart(2, "0")}-${String(dd0).padStart(2, "0")}`;
      const datePick = A.datePicker({ value: md, yearly: true, label: "Date", suffix: ", every year", onChange: (v) => { md = v; } });

      const whoRow = h("div", { class: "chips" });
      const drawWho = () => A.fill(whoRow, 
        ...people.map((p) => h("button", { class: "chip plain who" + (who === p ? " sel" : ""), "aria-pressed": String(who === p),
          style: { background: who === p ? "var(--paper)" : "transparent", boxShadow: who === p ? "none" : "inset 0 0 0 1.5px rgba(92,78,117,.28)" },
          onclick: () => { who = who === p ? null : p; drawWho(); } }, who === p ? A.check() : null, p)),
      );
      drawWho();

      // v8: picking photos makes this two steps, so say so.
      const step = h("div", { class: "step" });
      const saveBtn = btnDeep("Save", () => save());
      const drawStep = () => {
        const two = !existing && feel === "photos";
        step.textContent = "";
        step.style.display = two ? "" : "none";
        saveBtn.textContent = two ? "Next: pick photos" : "Save";
      };
      const feels = h("div", { class: "well", role: "radiogroup", "aria-label": "What would help on that day?" });
      const drawFeels = () => drawStep() || A.fill(feels, ...A.FEELS.map((f) =>
        h("button", { class: "pick", role: "radio", "aria-checked": String(feel === f.key), onclick: () => { feel = f.key; drawFeels(); } },
          tickBox(feel === f.key),
          h("div", { class: "t", style: { fontSize: "15px", fontWeight: 500 } }, f.label),
        )));
      drawFeels();

      const save = async () => {
        const name = nameIn.value.trim();
        if (!name) {
          nameIn.classList.add("field-ask");
          nameIn.addEventListener("input", () => nameIn.classList.remove("field-ask"), { once: true });
          return A.ask(nameAsk, nameIn, people[0] ? `Give the day a name first, like ${people[0]}’s birthday.` : "Give the day a name first, like Mum’s birthday.");
        }
        const dayId = existing ? existing.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        await update((mm) => {
          mm.days = mm.days || [];
          const cur = mm.days.find((x) => x.id === dayId);
          const next = { id: dayId, name, md, feel, who: who || null, quietOn: cur ? cur.quietOn : null };
          if (cur) Object.assign(cur, next); else mm.days.push(next);
        });
        const photos = (await A.loadDayPhotos())[dayId] || [];
        go(feel === "photos" && !photos.length ? `#/days/photos/${dayId}${existing ? "" : "/new"}` : "#/days");
      };

      const nameAsk = h("span", { class: "ask-line", role: "status" });
      app.append(
        back("Days to keep", "#/days"),
        step,
        title(existing ? "This day" : "Add a day"),
        h("label", { class: "field-wrap" }, h("span", { class: "k" }, "What’s the day"), nameIn, nameAsk),
        h("div", { class: "field-wrap" }, h("span", { class: "k" }, "Date"),
          datePick),
        people.length ? h("div", { class: "field-wrap" }, h("span", { class: "k" }, "Who it’s about"), whoRow) : null,
        h("div", { class: "label" }, "What would help on that day?"),
        feels,
        existing && existing.feel === "photos"
          ? h("button", { class: "btn-text", style: { alignSelf: "flex-start", width: "auto" }, onclick: () => go(`#/days/photos/${existing.id}`) }, "Change the photos")
          : null,
        // v8: remove sits up here, away from Save.
        existing ? A.twoTap("Remove this day", "Tap again to remove this day", async () => {
          await update((mm) => { mm.days = (mm.days || []).filter((x) => x.id !== existing.id); });
          const all = await A.loadDayPhotos(); delete all[existing.id]; await savePhotos(all);
          goBack("#/days");
        }) : null,
        h("div", { class: "foot" }, saveBtn),
      );
      if (!existing) setTimeout(() => nameIn.focus(), 60);
    };

    views.photos = async (s, id, fresh) => {
      const d = D();
      sheet(d.bg);
      const theDay = (s.modes.missing.days || []).find((x) => x.id === id);
      if (!theDay) return go("#/days");
      const all = await A.loadDayPhotos();
      let picks = (all[id] || []).slice();
      const grid = h("div", { class: "photo-grid" });
      const file = h("input", { type: "file", accept: "image/*", multiple: true, class: "visually-hidden", "aria-label": "Pick photos" });
      const useBtn = btnDeep("", async () => {
        if (!picks.length) return file.click();
        const cur = await A.loadDayPhotos(); cur[id] = picks; await savePhotos(cur);
        go("#/days");
      });
      const status = h("div", { class: "small", role: "status" });
      const draw = () => {
        A.fill(grid, 
          ...picks.map((src, i) => h("div", { class: "photo" },
            h("img", { src, alt: `Photo ${i + 1}` }),
            h("button", { class: "photo-x", "aria-label": `Take out photo ${i + 1}`, onclick: () => { picks.splice(i, 1); draw(); } }, "×"),
          )),
          picks.length < MAX_PHOTOS ? h("button", { class: "photo add-photo", onclick: () => file.click() }, h("span", {}, "+"), h("span", { class: "small" }, picks.length ? "Add more" : "Pick photos")) : null,
        );
        useBtn.textContent = picks.length ? (picks.length === 1 ? "Use this one" : `Use these ${picks.length}`) : "Pick photos";
      };
      file.addEventListener("change", async () => {
        const files = [...file.files].slice(0, MAX_PHOTOS - picks.length);
        status.textContent = files.length ? "Adding…" : "";
        for (const f of files) {
          try { picks.push(await shrink(f)); } catch { status.textContent = "One of those couldn’t be opened, so I left it out."; }
        }
        file.value = "";
        if (status.textContent === "Adding…") status.textContent = "";
        draw();
      });
      draw();
      app.append(
        back("This day", `#/days/edit/${id}`),
        title(`Pick a few photos for ${A.fmtMD(theDay.md)}`),
        grid, file, status,
        h("p", { class: "small" }, "They stay in Chrome, only here."),
        h("div", { class: "foot" }, useBtn),
      );
    };

    views.today = async (s, id) => {
      const d = D();
      sheet(d.bg);
      boardShape();
      const theDay = (s.modes.missing.days || []).find((x) => x.id === id);
      if (!theDay) return go("#/");
      const feel = A.dayFeel(theDay);
      const photos = ((await A.loadDayPhotos())[id] || []);
      const lines = {
        photos: photos.length ? "You picked a few photos for today. Everything else stays quiet, like you asked." : "Everything else stays quiet, like you asked.",
        quiet: "Today stays quiet, like any other day.",
        extra: "Today is extra quiet. No ads, no sales, nothing loud.",
      };
      const noteFor = theDay.who ? `Write ${theDay.who} a note, just for you` : "Write a note, just for you";
      const noteHash = `#/jar/new${theDay.who ? "/" + encodeURIComponent(theDay.who) : ""}`;
      app.append(
        h("div", { class: "wordmark" }, "ajar"),
        h("div", { class: "today-head" },
          A.modeIcon("missing", d.ink),
          h("div", { class: "today-date", style: { color: d.ink } }, A.fmtMD(theDay.md)),
          h("h1", {}, `It’s ${A.dayPhrase(theDay.name)}.`),
          h("p", { class: "lead" }, lines[feel]),
        ),
        h("div", { class: "foot", style: { gap: "6px" } },
          feel === "photos" && photos.length ? btnDeep("See the photos you picked", () => go(`#/days/see/${id}`)) : null,
          h("button", { class: "btn", style: { background: "var(--paper)" }, onclick: () => go(noteHash) }, noteFor),
          feel === "photos"
            ? h("button", { class: "btn-text", onclick: async () => {
                await update((mm) => { const x = (mm.days || []).find((y) => y.id === id); if (x) x.quietOn = A.today(); });
                render();
              } }, "Actually, keep today quiet")
            : h("button", { class: "btn-text", onclick: () => go("#/") }, "Done"),
          h("p", { class: "small" }, "You asked me to keep this day. You can change how it goes in Days to keep."),
        ),
      );
    };

    views.see = async (s, id) => {
      const d = D();
      sheet(d.bg);
      const theDay = (s.modes.missing.days || []).find((x) => x.id === id);
      if (!theDay) return go("#/");
      const photos = (await A.loadDayPhotos())[id] || [];
      app.append(
        back("Back", `#/days/today/${id}`),
        h("div", { class: "today-date", style: { color: d.ink } }, `${A.fmtMD(theDay.md)} · ${theDay.name}`),
        h("div", { class: "polaroids" }, photos.map((src, i) =>
          h("figure", { class: "polaroid", style: { transform: `rotate(${[-1.2, 0.9, -0.5, 1.4][i % 4]}deg)`, animationDelay: `${120 + i * 140}ms` } },
            h("img", { src, alt: "" })))),
        h("div", { class: "foot" }, h("button", { class: "btn", style: { background: "var(--paper)" }, onclick: () => go(`#/days/today/${id}`) }, "Close")),
      );
    };

    return views;
  };
})();
