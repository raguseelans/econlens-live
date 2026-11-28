import { esc } from "../util.js";

const escRe = (t) => t.replace(/[\\.*+?^$|(){}[\]]/g, "\\$&");

// Ways a key term can appear in the text: in full, without a bracketed part, and the bracketed part alone ("CPI").
function variants(term) {
  const out = [term];
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(term);
  if (m) out.push(m[1], m[2]);
  return out.filter((v) => v.length >= 3);
}

// Wraps the first mention of each key term in a button that opens its definition.
function glossary(paragraphs, terms) {
  const map = new Map(); // lower-case variant -> index of the term
  terms.forEach((t, i) =>
    variants(t.term).forEach((v) => map.has(v.toLowerCase()) || map.set(v.toLowerCase(), i)),
  );
  if (!map.size) return paragraphs.map((p) => esc(p));
  const keys = [...map.keys()].sort((a, b) => b.length - a.length);
  const re = new RegExp(
    "(?<![\\w])(" + keys.map((k) => escRe(esc(k))).join("|") + ")(?![\\w])",
    "gi",
  );
  const used = new Set();
  return paragraphs.map((p) =>
    esc(p).replace(re, (hit) => {
      const i = map.get(hit.toLowerCase().replace(/&#39;/g, "'"));
      if (i === undefined || used.has(i)) return hit;
      used.add(i);
      return `<button type="button" class="gloss" data-gloss="${i}" aria-expanded="false">${hit}</button>`;
    }),
  );
}

const paragraphs = (list) => list.map((p) => `<p>${p}</p>`).join("");

export default {
  id: "summary",
  navKey: "nav_summary",
  render(art, ctx) {
    const body = (art.summary && art.summary.paragraphs) || [];
    const why = (art.why_it_matters && art.why_it_matters.paragraphs) || [];
    if (!body.length && !why.length) return "";
    const terms = art.key_terms || [];
    const marked = glossary([...body, ...why], terms);
    const b = marked.slice(0, body.length),
      w = marked.slice(body.length);
    return (
      `<section id="sec-summary"><h2>${esc(ctx.cur.label("summary_heading"))}</h2>${paragraphs(b)}` +
      (w.length
        ? `<h3 style="margin-top:1.6rem">${esc(ctx.cur.label("why_heading"))}</h3><div class="panel tint">${paragraphs(w)}</div>`
        : "") +
      "</section>"
    );
  },

  // One definition at a time, in a small box next to the word. Works by tap, click and keyboard; Escape closes it.
  mount(root, art, ctx) {
    const terms = art.key_terms || [];
    const buttons = [...root.querySelectorAll("button.gloss")];
    if (!buttons.length) return;
    const pop = document.createElement("div");
    pop.className = "glosspop";
    pop.id = "glosspop";
    pop.hidden = true;
    pop.innerHTML =
      '<b class="gt"></b><span class="gd"></span><button type="button" class="gx"></button>';
    pop.querySelector(".gx").textContent = "\u00d7";
    pop.querySelector(".gx").setAttribute("aria-label", ctx.cur.label("gloss_close"));
    document.body.append(pop);
    let open = null;
    const close = (back) => {
      pop.hidden = true;
      if (open) open.setAttribute("aria-expanded", "false");
      if (back && open) open.focus();
      open = null;
    };
    const place = (btn) => {
      const r = btn.getBoundingClientRect(),
        w = Math.min(320, window.innerWidth - 24);
      pop.style.width = w + "px";
      pop.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
      pop.hidden = false;
      const below = r.bottom + 8,
        h = pop.offsetHeight;
      pop.style.top =
        (below + h > window.innerHeight && r.top - h - 8 > 0 ? r.top - h - 8 : below) + "px";
    };
    buttons.forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (open === btn) return close(true);
        if (open) open.setAttribute("aria-expanded", "false");
        const t = terms[+btn.dataset.gloss];
        pop.querySelector(".gt").textContent = t.term;
        pop.querySelector(".gd").textContent = t.definition;
        btn.setAttribute("aria-expanded", "true");
        btn.setAttribute("aria-controls", "glosspop");
        open = btn;
        place(btn);
      };
    });
    pop.querySelector(".gx").onclick = () => close(true);
    const outside = (e) => {
      if (open && !pop.contains(e.target)) close(false);
    };
    document.addEventListener("click", outside);
    const onKey = (e) => {
      if (e.key === "Escape" && open) close(true);
    };
    document.addEventListener("keydown", onKey);
    // The page is rebuilt on every route change; clean up when this popup's buttons are gone.
    const gone = new MutationObserver(() => {
      if (!document.body.contains(buttons[0])) {
        pop.remove();
        document.removeEventListener("click", outside);
        document.removeEventListener("keydown", onKey);
        gone.disconnect();
      }
    });
    gone.observe(document.getElementById("app"), { childList: true });
  },
};
