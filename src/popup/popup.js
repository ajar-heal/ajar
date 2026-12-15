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

  const render = (s) => {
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
        h("div", { class: "bottom" }, h("button", { class: "btn", onclick: () => openSettings() }, "Open settings")),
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
        h("p", { class: "lead" }, "Pick a mode and we’ll keep what you’re not ready for out of your feeds. You can change it any time."),
        h("div", { class: "bottom" }, h("button", { class: "btn btn-primary", onclick: () => openSettings("#/modes") }, "Add a mode")),
      );
      return;
    }

    const chip = (p) =>
      p ? h("span", { class: "chip-quiet" }, "Paused on this site") : h("span", { class: "chip-ok" }, A.check(), "This computer is covered");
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
              }).then(() => chips.replaceChildren(chip(on))),
            ),
          ),
        ),
      );
    }

    app.append(h("div", { class: "bottom" }, h("button", { class: "btn", onclick: () => openSettings() }, "Open settings")));
  };

  render(await A.loadSettings());
})();
