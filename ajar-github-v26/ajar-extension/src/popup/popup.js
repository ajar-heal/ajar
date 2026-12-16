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
  const named = web ? A.siteFor(host) : null;
  const never = web && A.neverHere(host);
  let added = { every: false, hosts: [] };
  try { added = await A.addedSites(); } catch {}
  let site = named || (web && !never && A.isAddedHere(added, host) ? A.GENERIC_ANY : null);

  const lookOutHere = async (btn) => {
    let ok = false;
    try { ok = await A.addSite(host); } catch {}
    if (!ok) return;
    // The background starts it on open tabs too; this covers the tab in front.
    if (tab && tab.id != null) {
      A.api.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["src/shared/api.js", "src/shared/modes.js", "src/content/sites.js", "src/content/content.js"],
      }).catch(() => {});
    }
    site = A.GENERIC_ANY;
    justAdded = true;
    render(await A.loadSettings());
  };
  let justAdded = false;

  const render = async (s) => {
    app.replaceChildren();
    app.append(A.wordmark());

    const onModes = A.MODES.filter((d) => A.isModeActive(s.modes[d.id]));
    const groupOff = A.siteGroupOff(s, site);
    const paused = site && (groupOff || s.pausedSites.some((p) => host === p || host.endsWith("." + p)));

    // A place where people talk to you: left alone, always.
    if (never) {
      app.append(
        h("h1", {}, "Ajar leaves this site alone"),
        h("p", { class: "lead" }, "It’s where people talk to you, and messages from people always reach you."),
        h("div", { class: "bottom" }, h("button", { class: "btn", onclick: () => openSettings() }, "Open Ajar")),
      );
      return;
    }

    // A site that isn't on the list yet. One tap, and Chrome asks once.
    if (web && !site) {
      app.append(
        h("h1", {}, "Ajar isn’t looking out here yet"),
        h("p", { class: "lead" }, h("span", { class: "host" }, host), " isn’t on the list yet. Things here show up as usual for now."),
        h("p", { class: "note", style: { margin: 0 } }, "Chrome will ask you once, just for this site. You can take it off again in Where Ajar works."),
        h("div", { class: "bottom" },
          h("button", { class: "btn btn-primary", onclick: (e) => lookOutHere(e.currentTarget) }, "Look out here too"),
          h("button", { class: "btn-text", onclick: () => openSettings() }, "Open Ajar"),
        ),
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
      p ? h("span", { class: "chip-quiet" }, "Paused on this site")
        : justAdded ? h("span", { class: "chip-ok" }, A.check(), "Looking out here now")
        : h("span", { class: "chip-ok" }, A.check(), "You’re covered in Chrome");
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
