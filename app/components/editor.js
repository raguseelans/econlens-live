// The teacher's editors: the summary and "why it matters", the box of labelled points, and the chain of reasoning.
// Typing saves a draft on this device; nothing reaches the database until it is published. The limits shown here are
// there to help while typing: backend/edits.py checks them again before anything is saved.
import { esc } from "../util.js";
import * as drafts from "../drafts.js";
import { newCopying, newFigures } from "../factcheck.js";

const ABOUT_SOURCE = /\b(?:the|this) (?:news )?article\b(?!\s+\d)/gi;
const mentions = (v) => (JSON.stringify(v).match(ABOUT_SOURCE) || []).length;
const SECTION = {
  summary: "sec-summary",
  why_it_matters: "sec-summary",
  points: "sec-data",
  chain: "sec-theory",
};
const POINTS = { min: 3, max: 4, label: 40 };
const MARKS = { max: 4, words: 8 };
const copy = (v) => JSON.parse(JSON.stringify(v));
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;

// Problems that publishing would refuse.
function problems(field, value, published) {
  const out = [];
  if (field === "points") {
    const n = value.items.length;
    if (n < POINTS.min || n > POINTS.max) out.push(`Use ${POINTS.min} or ${POINTS.max} points.`);
    if (value.items.some((p) => !p.label.trim() || !p.text.trim()))
      out.push("Every point needs a label and some text.");
  } else if (field === "chain") {
    const titled = value.filter((s) => s.title !== null).length;
    if (titled && titled < value.length) out.push("Give every step a headline, or none of them.");
    value.forEach((s, i) => {
      const at = `Step ${i + 1}`,
        low = s.text.toLowerCase(),
        taken = [];
      if (!s.text.trim()) out.push(`${at} is empty.`);
      if (s.title && /[0-9£$€%]/.test(s.title)) out.push(`${at}: no figures in a headline.`);
      s.theory.forEach((m) => {
        const from = low.indexOf(m.phrase.toLowerCase()),
          to = from + m.phrase.length;
        if (!m.phrase.trim() || from < 0)
          out.push(`${at}: the highlighted words \u201c${m.phrase}\u201d are not in the step.`);
        else {
          if (taken.some(([a, b]) => from < b && a < to)) out.push(`${at}: highlights overlap.`);
          taken.push([from, to]);
        }
        if (words(m.phrase) > MARKS.words)
          out.push(`${at}: highlight at most ${MARKS.words} words at a time.`);
      });
      if (s.diagrams.some((d) => !d.caption.trim())) out.push(`${at}: a diagram needs a caption.`);
    });
  } else if (!value.length) out.push("This cannot be empty, so it will not be saved.");
  // wording that was already there does not block a publish; adding more does
  if (mentions(value) > mentions(published))
    out.push("Write about the event itself, not about \u201cthe article\u201d.");
  return out;
}

function input(label, value, onInput, rows) {
  const el = document.createElement("label");
  el.textContent = label;
  const box = document.createElement(rows ? "textarea" : "input");
  if (rows) box.rows = rows;
  box.value = value;
  box.oninput = () => onInput(box.value);
  el.appendChild(box);
  return el;
}

function choice(label, options, value, onChange) {
  const el = document.createElement("label");
  el.textContent = label;
  const sel = document.createElement("select");
  sel.innerHTML = options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
  sel.value = value;
  sel.onchange = () => onChange(sel.value);
  el.appendChild(sel);
  return el;
}

function button(text, onClick, disabled) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn";
  b.textContent = text;
  b.disabled = !!disabled;
  b.onclick = onClick;
  return b;
}

function group(legend, ...children) {
  const el = document.createElement("fieldset");
  const title = document.createElement("legend");
  title.textContent = legend;
  el.append(title, ...children);
  return el;
}

function tools(...buttons) {
  const el = document.createElement("div");
  el.className = "tools";
  el.append(...buttons);
  return el;
}

// The form for one part. It edits `value` in place, calls changed() on each keystroke and redraw() when boxes are
// added, removed or moved.
const FORMS = {
  paragraphs(ctx, art, field, value, changed) {
    const key = { summary: "summary_heading", why_it_matters: "why_heading" }[field];
    const heading = ctx.cur.label(key);
    const box = input(
      heading,
      value.join("\n\n"),
      (t) => {
        value.splice(0, value.length, ...drafts.toParagraphs(t));
        changed();
      },
      field === "summary" ? 8 : 4,
    );
    return [box];
  },

  points(ctx, art, field, value, changed, redraw) {
    const items = value.items.map((p, i) =>
      group(
        `Point ${i + 1}`,
        input(`Label (up to ${POINTS.label} characters)`, p.label, (t) => {
          p.label = t.slice(0, POINTS.label);
          changed();
        }),
        input(
          "Text",
          p.text,
          (t) => {
            p.text = t;
            changed();
          },
          4,
        ),
        tools(
          button(
            "Remove point",
            () => redraw(value.items.splice(i, 1)),
            value.items.length <= POINTS.min,
          ),
        ),
      ),
    );
    return [
      input("Heading of the box", value.title || "", (t) => {
        value.title = t.trim() ? t : null;
        changed();
      }),
      ...items,
      tools(
        button(
          "Add a point",
          () => redraw(value.items.push({ label: "", text: "" })),
          value.items.length >= POINTS.max,
        ),
      ),
    ];
  },

  chain(ctx, art, field, value, changed, redraw) {
    const concepts = art.theory.concepts || [];
    const terms = (art.key_terms || []).map((t) => t.term);
    const move = (i, by) => () => {
      const [step] = value.splice(i, 1);
      value.splice(i + by, 0, step);
      redraw();
    };
    return value.map((s, i) => {
      const marks = s.theory.map((m, j) => {
        const el = document.createElement("div");
        el.className = "mark";
        el.append(
          input("Highlighted words, exactly as in the step", m.phrase, (t) => {
            m.phrase = t;
            changed();
          }),
          choice(
            "Concept",
            concepts.map((c) => [c, c]),
            m.concept,
            (v) => {
              m.concept = v;
              changed();
            },
          ),
          choice("Key term", [["", "None"], ...terms.map((t) => [t, t])], m.term || "", (v) => {
            if (v) m.term = v;
            else delete m.term;
            changed();
          }),
          tools(button("Remove highlight", () => redraw(s.theory.splice(j, 1)))),
        );
        return el;
      });
      return group(
        `Step ${i + 1}`,
        tools(
          button("Move up", move(i, -1), i === 0),
          button("Move down", move(i, 1), i === value.length - 1),
        ),
        input("Headline", s.title || "", (t) => {
          s.title = t.trim() ? t : null;
          changed();
        }),
        input(
          "Step",
          s.text,
          (t) => {
            s.text = t.replace(/\s*\n\s*/g, " ");
            changed();
          },
          5,
        ),
        ...marks,
        tools(
          button(
            "Add a highlight",
            () => redraw(s.theory.push({ phrase: "", concept: concepts[0] })),
            s.theory.length >= MARKS.max || !concepts.length,
          ),
        ),
        ...s.diagrams.map((d) =>
          input(
            "Caption of the diagram beside this step",
            d.caption,
            (t) => {
              d.caption = t;
              changed();
            },
            3,
          ),
        ),
      );
    });
  },
};

export function openEditor(ctx, id, which) {
  const published = ctx.store.publishedArticle(id);
  const fields = which === "summary" ? ["summary", "why_it_matters"] : [which];
  const titles = {
    summary: "Edit the text",
    points: "Edit the points box",
    chain: "Edit the chain",
  };
  const hints = {
    summary: "Leave a blank line between paragraphs.",
    points: "",
    chain: "Highlights and diagrams move with their step.",
  };
  const dialog = document.createElement("dialog");
  dialog.className = "editor no-print";
  dialog.innerHTML =
    `<form method="dialog"><h2>${titles[which]}</h2>` +
    `<p class="hint">${hints[which]} Your draft is saved on this device as you type.</p>` +
    '<div class="parts"></div><div class="row">' +
    '<button type="button" class="linkbtn inline discard">Discard my draft</button>' +
    '<button class="btn primary">Show on the page</button></div></form>';
  document.body.appendChild(dialog);

  const parts = fields.map((field) => {
    const el = document.createElement("div");
    dialog.querySelector(".parts").appendChild(el);
    const now = drafts.valueOf(published, field);
    let value;
    const draw = () => {
      const draft = drafts.get(id, field);
      const stale = document.createElement("p");
      stale.className = "stale";
      stale.hidden = !draft || drafts.same(draft.before, now);
      stale.textContent = "The published version has changed since you started this draft. ";
      const link = (text, act) => {
        const b = button(text, act);
        b.className = "linkbtn inline";
        return b;
      };
      stale.append(
        link("Keep my draft", () => {
          drafts.set(id, field, now, drafts.get(id, field).after);
          draw();
        }),
        " or ",
        link("use the published version", () => {
          drafts.discard(id, field);
          load();
        }),
      );
      const err = document.createElement("p"),
        warn = document.createElement("p");
      err.className = "err";
      warn.className = "warn";
      let latest = 0;
      const check = async () => {
        const turn = ++latest;
        const found = problems(field, value, now);
        const show = () => {
          err.textContent = found.length ? `${found.join(" ")} Publishing would be refused.` : "";
          err.hidden = !found.length;
        };
        show();
        const added = newFigures(published, field, value);
        warn.textContent = published.source_check
          ? `Not found in the source, so please check: ${added.join(", ")}`
          : `No record of the source for this article. Please check new figures: ${added.join(", ")}`;
        warn.hidden = !added.length;
        const copied = await newCopying(published, field, now, value);
        if (turn !== latest || !copied.length) return;
        found.push(
          `Copied from the source: \u201c${copied[0]} \u2026\u201d. Reword it or put it in quotation marks.`,
        );
        show();
      };
      const changed = () => {
        const before = (drafts.get(id, field) || {}).before || now;
        // an emptied summary is not kept as a draft, so the page never loses its text
        const keep = Array.isArray(value) && !value.length ? null : copy(value);
        if (keep && drafts.set(id, field, before, keep) === false) {
          warn.textContent =
            "This browser will not keep the draft. Publish before closing the page.";
          warn.hidden = false;
          return;
        }
        check();
      };
      const redraw = () => {
        changed();
        const at = dialog.scrollTop;
        draw();
        dialog.scrollTop = at;
      };
      const form = FORMS[field] || FORMS.paragraphs;
      el.replaceChildren(...form(ctx, published, field, value, changed, redraw), err, warn, stale);
      check();
    };
    const load = () => {
      const draft = drafts.get(id, field);
      value = copy(draft ? draft.after : now);
      draw();
    };
    load();
    return { field, load };
  });

  dialog.querySelector(".discard").onclick = () => {
    if (!confirm("Discard your draft of this part?")) return;
    parts.forEach(({ field, load }) => {
      drafts.discard(id, field);
      load();
    });
  };
  // Closing by any route (the button or Escape) redraws the page with the draft on it.
  dialog.addEventListener("close", async () => {
    dialog.remove();
    await ctx.render();
    ctx.openSection(SECTION[which]);
  });
  dialog.showModal();
}
