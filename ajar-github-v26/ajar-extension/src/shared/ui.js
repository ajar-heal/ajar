/* Small helpers shared by the popup and the settings page. */
(function () {
  const A = (self.Ajar = self.Ajar || {});

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* Steph's drawing for a mode, in that mode's ink. */
  A.modeIcon = (id, color) => {
    const icon = A.ICONS[id];
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", icon.vb);
    svg.setAttribute("aria-hidden", "true");
    svg.style.color = color;
    for (const d of icon.d) {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("fill", "currentColor");
      p.setAttribute("fill-rule", "evenodd");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  };

  /* Tiny element builder: h("div", {class: "x", onclick}, child, "text") */
  // replaceChildren() writes null/false as the text "null": skip them, like A.h does.
  A.fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
  A.h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k === "class") el.className = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.appendChild(typeof kid === "string" ? document.createTextNode(kid) : kid);
    }
    return el;
  };

  /* A mode color a little deeper: the primary button on that mode's screen. */
  A.deeper = (hex, amount = 0.075) => {
    let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hh = 0, ss = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      ss = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      hh = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      hh /= 6;
    }
    l = Math.max(0, l - amount);
    const f = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + ss) : l + ss - l * ss, p = 2 * l - q;
    return "#" + [hh + 1 / 3, hh, hh - 1 / 3].map((t) => Math.round(f(p, q, t) * 255).toString(16).padStart(2, "0")).join("");
  };

  A.toggle = (label, on, onchange) =>
    A.h("button", { class: "toggle", "aria-label": label, "aria-pressed": on ? "true" : "false", onclick: (e) => {
      const btn = e.currentTarget;
      const next = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(next));
      // v9: a little "click" you can feel. Turning on pops and buzzes for a
      // moment; turning off just settles. Phones that can vibrate do, briefly.
      btn.classList.remove("pop-on", "pop-off"); void btn.offsetWidth;
      btn.classList.add(next ? "pop-on" : "pop-off");
      const card = btn.closest(".mode-card");
      if (card && next) { card.classList.remove("card-on"); void card.offsetWidth; card.classList.add("card-on"); }
      try { navigator.vibrate && navigator.vibrate(next ? [10, 40, 14] : 8); } catch (_) {}
      onchange(next);
    } }, A.h("span"));

  /* v15: "Ajar" in Steph's hand. Look "c" (Steph, 12-17): words only, since
     the toolbar jar brought them here and "Your jar" below has her jar too.
     "b" puts the small jar mark in front. */
  A.WM_LOOK = A.WM_LOOK || "c";
  // v19: the logo is a way home (Steph). In the popup it opens Ajar's page.
  A.wordmark = () => A.h("a", { class: "wordmark", href: "#/", "aria-label": "Ajar, home",
      onclick: (e) => {
        if (/options\.html$/.test(location.pathname)) return; // the page's own router takes "#/"
        e.preventDefault();
        (A.api.runtime.openOptionsPage ? A.api.runtime.openOptionsPage() : open(A.api.runtime.getURL("src/options/options.html")));
        if (/popup\.html$/.test(location.pathname)) close();
      } },
    A.WM_LOOK === "b" ? A.h("img", { src: A.api.runtime.getURL("assets/logo/jar-mark.png"), alt: "" }) : null,
    A.h("span", { class: "wm-hand" }, "Ajar"));

  A.check = () => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5");
    svg.appendChild(p);
    return svg;
  };
})();
