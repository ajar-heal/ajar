/* The toolbar popup. Follows "On your computer · v3", boards 1 and 2. */
(async function () {
  const A = self.Ajar;
  const { h } = A;
  const app = document.getElementById("app");

  const openSettings = (hash = "") => {
    A.api.tabs.create({ url: A.api.runtime.getURL("src/options/options.html" + hash) });
    window.close();
  };

  let tab = null;
  try {
    [tab] = await A.api.tabs.query({ active: true, currentWindow: true });
  } catch {}
  // popup.html?preview=<url> renders the popup as if that page were open
  // (used for screenshots and tests; the toolbar never passes it).
  const preview = new URLSearchParams(location.search).get("preview");
  if (preview) tab = { url: preview };
  let host = "";
  let web = false;
  try {
    const u = new URL(tab && tab.url);
    web = u.protocol === "http:" || u.protocol === "https:";
    host = u.hostname.replace(/^www\./, "");
  } catch {}
  const site = web ? A.siteFor(host) : null;

  const render = async (s) => {
    app.replaceChildren();
    app.append(h("div", { class: "wordmark" }, "ajar"));

    const onModes = A.MODES.filter((d) => A.isModeActive(s.modes[d.id]));
    const paused = site && s.pausedSites.some((p) => host === p || host.endsWith("." + p));

    // Board 2: a site we can't cover.
    if (web && !site) {
      app.append(
        h("h1", {}, "We can’t cover this site yet"),
        h("p", { class: "lead" }, "Some sites build their pages in a way we can’t read yet. Things here will show up as usual."),
        h("p", { class: "note", style: { margin: 0 } }, "Sites we cover: Instagram, X, Facebook, YouTube, Reddit, LinkedIn and most news sites."),
        h("div", { class: "bottom" }, h("button", { class: "btn", onclick: () => openSettings() }, "Open Ajar")),
      );
      return;
    }

    if (A.onBreak(s)) {
      // "On a break · blue ribbon"
      const rib = h("div", { class: "ribbon", "aria-hidden": "true" });
      fetch(A.api.runtime.getURL("assets/break-ribbon.svg")).then((r) => r.text()).then((svg) => { rib.innerHTML = svg; });
      app.prepend(rib);
      app.append(
        h("h1", { style: { marginTop: "14px" } }, "Ajar is taking a break."),
        h("p", { class: "lead" }, A.breakSentence(s.breakUntil)),
        h("div", { class: "chips" }, h("span", { class: "chip-quiet", style: { background: "#E8E0D6" } }, A.breakChip(s.breakUntil))),
        h("div", { class: "bottom" },
          h("button", { class: "btn", onclick: () => A.updateSettings((x) => { x.breakUntil = 0; }).then(render) }, "Turn back on now"),
        ),
      );
      return;
    }

    if (!onModes.length) {
      app.append(
        h("h1", {}, "Nothing’s switched on yet"),
        h("p", { class: "lead" }, "Tell me what you’d rather not run into, and I’ll keep it out of your way."),
        h("div", { class: "bottom" }, h("button", { class: "btn btn-primary", onclick: () => openSettings("#/modes") }, "Add a mode")),
      );
      return;
    }

    // A day they keep, set up to show photos (Missing someone · On the day).
    // Quiet and extra-quiet days stay quiet: no card for those.
    const md0 = A.today().slice(5);
    for (const day of (s.modes.missing.days || []).filter((x) => x.md === md0 && A.isModeActive(s.modes.missing) && A.dayFeel(x) === "photos")) {
      const d = A.modeById("missing");
      app.append(h("button", { class: "day-card", style: { background: d.bg }, onclick: () => openSettings(`#/days/today/${day.id}`) },
        A.modeIcon("missing", d.ink),
        h("div", {}, h("div", { class: "k", style: { color: d.ink } }, A.fmtMD(day.md)), h("div", { class: "t" }, `It’s ${A.dayPhrase(day.name)}.`)),
      ));
    }

    // A note the person asked to see today ("Show it to me on a day I keep").
    const jar = (await A.api.storage.local.get("jar")).jar || [];
    const md = A.today().slice(5);
    for (const n of jar.filter((x) => x.showOn === md).slice(0, 2)) {
      app.append(h("button", { class: "today-note", onclick: () => openSettings(`#/jar/note/${n.id}`) },
        h("span", { class: "k" }, n.to && n.to.kind === "person" && n.to.name ? `Your note to ${n.to.name}, for today` : "Your note, for today"),
        h("span", { class: "t" }, n.title || (n.body || "").split("\n")[0]),
      ));
    }

    const chip = (p) =>
      p ? h("span", { class: "chip-quiet" }, "Paused on this site") : h("span", { class: "chip-ok" }, A.check(), "You’re covered in Chrome");
    const chips = h("div", { class: "chips" }, chip(paused));
    app.append(
      chips,
      h("div", { class: "label" }, "Switched on"),
      h("div", { class: "modes" },
        onModes.map((d) =>
          h("button", { class: "mode-card", style: { background: d.bg }, onclick: () => openSettings("#/mode/" + d.id) },
            A.modeIcon(d.id, d.ink),
            h("div", {}, h("div", { class: "t" }, d.title), h("div", { class: "s" }, A.subline(d, s.modes[d.id]))),
          ),
        ),
        A.MODES.length > onModes.length
          ? h("button", { class: "btn-text add-mode", onclick: () => openSettings("#/modes") }, "+ Add a mode")
          : null,
      ),
    );

    if (site) {
      app.append(
        h("div", { class: "well" },
          h("div", { class: "row" },
            h("div", {}, h("div", { class: "t" }, "Pause on this site")),
            A.toggle("Pause on this site", paused, (on) =>
              A.updateSettings((x) => {
                x.pausedSites = x.pausedSites.filter((p) => p !== host);
                if (on) x.pausedSites.push(host);
              }).then(() => A.fill(chips, chip(on))),
            ),
          ),
        ),
      );
    }

    app.append(h("div", { class: "bottom" },
      h("button", { class: "btn", onclick: () => openSettings() }, "Open Ajar"),
      h("button", { class: "btn-text jar-link", onclick: () => openSettings("#/jar") },
        h("img", { src: "../../assets/jar/jar-icon.svg", alt: "" }), "Your jar"),
    ));
  };

  render(await A.loadSettings());
})();
