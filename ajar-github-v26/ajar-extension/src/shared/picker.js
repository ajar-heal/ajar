/*
 * Ajar's own date picker, in English and in Ajar's style, instead of the
 * browser's (which follows the system language and looks out of place).
 *
 *   A.datePicker({ value: "MM-DD", yearly: true, onChange })        a day every year
 *   A.datePicker({ value: "YYYY-MM-DD", min: "YYYY-MM-DD", onChange }) one date
 *
 * The panel opens in place, under the field, so it never covers anything.
 */
(function () {
  const A = self.Ajar;
  const { h } = A;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WEEK = ["S", "M", "T", "W", "T", "F", "S"];
  const pad = (n) => String(n).padStart(2, "0");
  const daysIn = (y, m) => new Date(y, m, 0).getDate(); // m is 1-12
  const NS = "http://www.w3.org/2000/svg";
  const arrow = (d) => {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "18"); s.setAttribute("height", "18");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2.2");
    s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); s.appendChild(p);
    return s;
  };

  A.fmtDate = (iso, yearly) => {
    if (!iso) return "";
    if (yearly) return `${MONTHS[Number(iso.slice(0, 2)) - 1]} ${Number(iso.slice(3, 5))}`;
    return new Date(iso + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  };

  A.datePicker = ({ value, onChange, yearly = false, min = null, label = "Date", suffix = "" }) => {
    const now = new Date();
    let cur = value || null;
    let vy = cur && !yearly ? Number(cur.slice(0, 4)) : now.getFullYear();
    let vm = cur ? Number(yearly ? cur.slice(0, 2) : cur.slice(5, 7)) : now.getMonth() + 1;
    let open = false;

    const text = h("span", { class: "dp-text" });
    const field = h("button", { type: "button", class: "dp-field", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-label": label },
      text, arrow("M6 9l6 6 6-6"));
    const panel = h("div", { class: "dp-panel", role: "dialog", "aria-label": label, hidden: true });
    const wrap = h("div", { class: "dp" }, field, panel);

    const showText = () => {
      text.textContent = cur ? A.fmtDate(cur, yearly) + suffix : "Pick a day";
      text.classList.toggle("dp-empty", !cur);
    };

    const iso = (d) => (yearly ? `${pad(vm)}-${pad(d)}` : `${vy}-${pad(vm)}-${pad(d)}`);
    const move = (step) => {
      vm += step;
      if (vm < 1) { vm = 12; if (!yearly) vy--; }
      if (vm > 12) { vm = 1; if (!yearly) vy++; }
      draw(true);
    };

    const draw = (keepFocus) => {
      const n = yearly ? [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][vm - 1] : daysIn(vy, vm);
      const lead = yearly ? 0 : new Date(vy, vm - 1, 1).getDay();
      const minMonth = min ? min.slice(0, 7) : null;
      const prevOff = !yearly && minMonth && `${vy}-${pad(vm)}` <= minMonth;
      const cells = [];
      for (let i = 0; i < lead; i++) cells.push(h("span", { class: "dp-blank" }));
      for (let d = 1; d <= n; d++) {
        const v = iso(d);
        const off = !yearly && min && v < min;
        const sel = v === cur;
        const isToday = !yearly && v === A.today();
        cells.push(h("button", {
          type: "button", class: "dp-day" + (sel ? " sel" : "") + (isToday ? " today" : ""), disabled: off || null,
          "aria-pressed": String(sel), "aria-label": A.fmtDate(v, yearly),
          onclick: () => { cur = v; showText(); close(); onChange && onChange(v); },
        }, String(d)));
      }
      A.fill(panel, 
        h("div", { class: "dp-head" },
          h("button", { type: "button", class: "dp-nav", "aria-label": "Previous month", disabled: prevOff || null, onclick: () => move(-1) }, arrow("M15 6l-6 6 6 6")),
          h("div", { class: "dp-title", "aria-live": "polite" }, yearly ? MONTHS[vm - 1] : `${MONTHS[vm - 1]} ${vy}`),
          h("button", { type: "button", class: "dp-nav", "aria-label": "Next month", onclick: () => move(1) }, arrow("M9 6l6 6-6 6")),
        ),
        yearly ? h("div", { class: "dp-note" }, "Every year") : h("div", { class: "dp-week" }, WEEK.map((w) => h("span", {}, w))),
        h("div", { class: "dp-grid" }, cells),
      );
      if (keepFocus) panel.querySelector(".dp-nav:not([disabled])")?.focus();
    };

    const onDoc = (e) => { if (!wrap.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === "Escape") { close(); field.focus(); } };
    function close() {
      if (!open) return;
      open = false; panel.hidden = true; field.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", onDoc, true); document.removeEventListener("keydown", onKey, true);
    }
    const show = () => {
      open = true; draw(); panel.hidden = false; field.setAttribute("aria-expanded", "true");
      document.addEventListener("pointerdown", onDoc, true); document.addEventListener("keydown", onKey, true);
      (panel.querySelector(".dp-day.sel") || panel.querySelector(".dp-day:not([disabled])"))?.focus({ preventScroll: true });
      panel.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    field.addEventListener("click", () => (open ? close() : show()));

    showText();
    wrap.getValue = () => cur;
    return wrap;
  };
})();
