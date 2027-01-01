// The teacher's editors: the summary and "why it matters", the box of labelled points, and the chain of reasoning with
// its key terms and course concepts, the evaluation points,
// the practice questions, and the headline figures and charts.
// Typing saves a draft on this device; nothing reaches the database until it is published. The limits shown here are
// there to help while typing: backend/edits.py checks them again before anything is saved.
import { esc } from "../util.js";
import * as drafts from "../drafts.js";
import { trendChart, trendLegend, trendSeries } from "../charts/trend.js";
import { newCopying, newFigures } from "../factcheck.js";

const ABOUT_SOURCE = /\b(?:the|this) (?:news )?article\b(?!\s+\d)/gi;
const mentions = (v) => (JSON.stringify(v).match(ABOUT_SOURCE) || []).length;
const SECTION = {
  summary: "sec-summary",
  why_it_matters: "sec-summary",
  points: "sec-data",
  chain: "sec-theory",
  key_terms: "sec-theory",
  concepts: "sec-theory",
  evaluation: "sec-theory",
  figures: "sec-data",
  questions: "sec-practice",
};
// The set each article normally has (DEFAULT_SET in backend/validate.py). Another set can be published, with a warning.
const USUAL = { mcq: 3, explain5: 1, assess10: 1 };
const KEYS = ["A", "B", "C", "D"];
const EVALUATION = { min: 3, max: 5, label: 40 };
const TERMS = { min: 5, max: 10 };
const CONCEPTS = { min: 3 };
const POINTS = { min: 3, max: 4, label: 40 };
const MARKS = { max: 4, words: 8 };
// How many of each the page can draw (the limits in contract/article.schema.json).
const ROWS = { facts: [2, 4], chart: [2, 6], share: [2, 8], bars: [2, 5] };
// The series a pasted Our World in Data chart address asks for, as backend/series.py names them.
export function owidKeys(link) {
  const found = link
    .trim()
    .match(/^https:\/\/ourworldindata\.org\/grapher\/([a-z0-9-]+)\?(?:[^#]*&)?country=([^&#]+)/);
  if (!found) return [];
  let codes;
  try {
    codes = decodeURIComponent(found[2]).split("~").filter(Boolean);
  } catch {
    return [];
  }
  if (!codes.length || codes.length > 3 || !codes.every((c) => /^([A-Z]{3}|OWID_[A-Z_]+)$/.test(c)))
    return [];
  return codes.map((code) => `owid:${found[1]}:${code}`);
}
const copy = (v) => JSON.parse(JSON.stringify(v));
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;

// Problems that publishing would refuse.
function problems(field, value, published, values) {
  const out = [];
  const twice = (names) => new Set(names.map((n) => n.trim().toLowerCase())).size < names.length;
  if (field === "key_terms") {
    if (value.length < TERMS.min || value.length > TERMS.max)
      out.push(`Keep ${TERMS.min} to ${TERMS.max} of them.`);
    value
      .filter((t) => !t.definition.trim())
      .forEach((t) => out.push(`\u201c${t.term}\u201d needs a definition.`));
    if (twice(value.map((t) => t.term))) out.push("The same term is listed twice.");
  } else if (field === "concepts") {
    if (value.length < CONCEPTS.min) out.push(`Keep at least ${CONCEPTS.min}.`);
    if (twice(value)) out.push("The same concept is listed twice.");
  } else if (field === "points") {
    const n = value.items.length;
    if (n < POINTS.min || n > POINTS.max) out.push(`Use ${POINTS.min} or ${POINTS.max} points.`);
    if (value.items.some((p) => !p.label.trim() || !p.text.trim()))
      out.push("Every point needs a label and some text.");
  } else if (field === "evaluation") {
    if (value.length < EVALUATION.min || value.length > EVALUATION.max)
      out.push(`Use ${EVALUATION.min} to ${EVALUATION.max} points.`);
    if (value.some((p) => !p.label.trim() || !p.text.trim()))
      out.push("Every point needs a label and some text.");
  } else if (field === "figures") {
    const number = (n) => typeof n === "number";
    const blank = (t) => !String(t ?? "").trim();
    if (blank(value.title)) out.push("The section needs a heading.");
    if ((value.facts || []).some((f) => blank(f.value) || blank(f.label)))
      out.push("Every headline figure needs a figure and a label.");
    const c = value.chart;
    if (c) {
      if (blank(c.caption)) out.push("The chart needs a caption.");
      if (c.labels.some(blank) || !c.values.every(number))
        out.push("Every bar needs a label and a number.");
    }
    if (value.share && !value.share.parts.every((p) => number(p.value) && !blank(p.label)))
      out.push("Every part of the share bar needs a label and a number.");
    if (value.bars && !value.bars.rows.every((r) => number(r.value) && !blank(r.label)))
      out.push("Every row needs a label and a number.");
    [value.trend, ...(value.more_trends || [])].forEach((t) => {
      if (!t) return;
      if (t.origin === "official") {
        if (!(t.official.start >= 1990)) out.push("Start an official chart in 1990 or later.");
      } else if (t.series.some((s) => s.points.length < 3 || !s.points.every((p) => number(p[1]))))
        out.push("A line needs at least three points, each written as date = number.");
    });
  } else if (field === "questions") {
    if (!value.length) out.push("Keep at least one question.");
    value.forEach((q, i) => {
      const at = `Question ${i + 1}`;
      if (!q.prompt.trim()) out.push(`${at} needs its wording.`);
      if (q.kind === "mcq") {
        if (q.options.some((o) => !o.text.trim())) out.push(`${at} needs all four choices.`);
        else if (twice(q.options.map((o) => o.text))) out.push(`${at} has the same choice twice.`);
        if (!q.explanation.trim()) out.push(`${at} needs an explanation.`);
      } else if (q.answer_guide.rows.some((r) => !r.points.length))
        out.push(`${at} needs at least one answer point for every skill.`);
      const m = q.model_answer;
      if (
        m &&
        [
          ...m.full.flatMap((p) => [p.move, p.text, p.why]),
          m.improve.weak,
          m.improve.stronger,
          m.improve.changes.join(""),
        ].some((t) => !t.trim())
      )
        out.push(`${at}: the model answer has an empty box.`);
    });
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
        if (values.concepts && !values.concepts.includes(m.concept))
          out.push(`${at}: the concept \u201c${m.concept}\u201d is not in the list.`);
        if (m.term && values.key_terms && !values.key_terms.some((t) => t.term === m.term))
          out.push(`${at}: the term \u201c${m.term}\u201d is not in the list.`);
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

function fold(summary, ...children) {
  const el = document.createElement("details");
  const title = document.createElement("summary");
  title.textContent = summary;
  el.append(title, ...children);
  return el;
}

function note(text) {
  const el = document.createElement("p");
  el.className = "hint";
  el.textContent = text;
  return el;
}

// A definition can be on screen twice (beside its highlight and in the list), so typing in one updates the other.
function definitionBox(entry, changed) {
  const el = input(
    `Definition of ${entry.term}`,
    entry.definition,
    (v) => {
      entry.definition = v;
      el.closest("dialog")
        .querySelectorAll("textarea[data-term]")
        .forEach((box) => {
          if (box.dataset.term === entry.term && box.value !== v) box.value = v;
        });
      changed();
    },
    3,
  );
  el.querySelector("textarea").dataset.term = entry.term;
  return el;
}

// Adds a concept that is not in the article's list, and uses it for this highlight.
function newConcept(lists, mark) {
  let name = "";
  return fold(
    "New concept",
    input("Name of the concept", "", (v) => (name = v)),
    tools(
      button("Add and use it", () => {
        const wanted = name.trim();
        if (!wanted) return;
        const found = lists.concepts.find((c) => c.toLowerCase() === wanted.toLowerCase());
        if (!found) lists.concepts.push(wanted);
        mark.concept = found || wanted;
        lists.commit();
      }),
    ),
  );
}

// Searches the bank of terms used across all articles, or takes a new one, and uses it for this highlight.
function findTerm(lists, mark) {
  let term = "",
    definition = "",
    offered = "";
  const why = note("");
  const def = input("Definition", "", (v) => (definition = v), 3);
  const search = input("Search all key terms, or type a new one", "", (v) => {
    term = v;
    const known = lists.bank.get(v.trim().toLowerCase());
    // fill in a known definition, without overwriting one the teacher has typed
    if (definition === offered) {
      offered = known ? known.definition : "";
      definition = def.querySelector("textarea").value = offered;
    }
  });
  search.querySelector("input").setAttribute("list", "termbank");
  return fold(
    "Find or add a key term",
    search,
    def,
    tools(
      button("Add and use it", () => {
        const wanted = term.trim();
        const same = (t) => t.term.toLowerCase() === wanted.toLowerCase();
        const here = lists.key_terms.find(same);
        if (!wanted) why.textContent = "Type a term first.";
        else if (here) {
          mark.term = here.term;
          lists.commit();
        } else if (!definition.trim()) why.textContent = "Give it a definition.";
        else if (lists.key_terms.length >= TERMS.max)
          why.textContent = `There are already ${TERMS.max}. Remove one below that is not highlighted.`;
        else {
          const known = lists.bank.get(wanted.toLowerCase());
          mark.term = known ? known.term : wanted;
          lists.key_terms.push({ term: mark.term, definition: definition.trim() });
          lists.commit();
        }
      }),
    ),
    why,
  );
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

  key_terms(ctx, art, field, value, changed, redraw, lists) {
    const used = new Set(lists.chain.flatMap((s) => s.theory.map((m) => m.term)));
    return [
      group(
        ctx.cur.label("terms_heading"),
        ...value.flatMap((t, i) => [
          definitionBox(t, changed),
          tools(
            button(
              `Remove ${t.term}`,
              () => lists.commit(value.splice(i, 1)),
              used.has(t.term) || value.length <= TERMS.min,
            ),
          ),
        ]),
        note("A highlighted term cannot be removed."),
      ),
    ];
  },

  concepts(ctx, art, field, value, changed, redraw, lists) {
    const used = new Set(lists.chain.flatMap((s) => s.theory.map((m) => m.concept)));
    return [
      group(
        ctx.cur.label("concepts_heading"),
        ...value.map((c, i) =>
          tools(
            note(c),
            button(
              "Remove",
              () => lists.commit(value.splice(i, 1)),
              used.has(c) || value.length <= CONCEPTS.min,
            ),
          ),
        ),
        note("A highlighted concept cannot be removed."),
      ),
    ];
  },

  evaluation(ctx, art, field, value, changed, redraw) {
    const move = (from, to) => redraw(value.splice(to, 0, ...value.splice(from, 1)));
    const items = value.map((p, i) =>
      group(
        `Point ${i + 1}`,
        input(`Label (up to ${EVALUATION.label} characters)`, p.label, (t) => {
          p.label = t.slice(0, EVALUATION.label);
          changed();
        }),
        input(
          "Text",
          p.text,
          (t) => {
            p.text = t;
            changed();
          },
          5,
        ),
        tools(
          button("Move up", () => move(i, i - 1), i === 0),
          button("Move down", () => move(i, i + 1), i === value.length - 1),
          button("Remove point", () => redraw(value.splice(i, 1)), value.length <= EVALUATION.min),
        ),
      ),
    );
    return [
      ...items,
      tools(
        button(
          "Add a point",
          () => redraw(value.push({ label: "", text: "" })),
          value.length >= EVALUATION.max,
        ),
      ),
    ];
  },

  figures(ctx, art, field, value, changed, redraw) {
    const typed = (label, obj, key, rows) =>
      input(
        label,
        String(obj[key] ?? ""),
        (t) => {
          obj[key] = t;
          changed();
        },
        rows,
      );
    // a number while it reads as one, so that the draft keeps what was typed until then
    const amount = (label, obj, key) =>
      input(label, String(obj[key] ?? ""), (t) => {
        const n = Number(t.replace(/,/g, "").replace("\u2212", "-"));
        obj[key] = t.trim() && Number.isFinite(n) ? n : t;
        changed();
      });
    // rows that can be added and removed; a part left with none is taken off the page
    const rows = (name, list, fields, blank, drop, add) => {
      const [min, max] = ROWS[name];
      return [
        ...list.map((row, i) =>
          group(
            `${i + 1}`,
            ...fields(row, i),
            tools(button("Remove", () => redraw(drop(i)), list.length <= min)),
          ),
        ),
        tools(button("Add a row", () => redraw(add(blank())), list.length >= max)),
      ];
    };
    const remove = (key, name) =>
      tools(button(`Remove this ${name}`, () => redraw(delete value[key])));
    const out = [typed("Section heading", value, "title")];

    if (value.facts)
      out.push(
        group(
          "Headline figures",
          ...rows(
            "facts",
            value.facts,
            (f) => [typed("Figure", f, "value"), typed("Label", f, "label")],
            () => ({ value: "", label: "" }),
            (i) => value.facts.splice(i, 1),
            (f) => value.facts.push(f),
          ),
          remove("facts", "set of figures"),
        ),
      );
    const c = value.chart;
    if (c)
      out.push(
        group(
          "Bar chart",
          typed("Title", c, "title"),
          typed("Unit", c, "unit"),
          typed("Caption", c, "caption", 3),
          ...rows(
            "chart",
            c.labels,
            (_, i) => [
              input("Label", c.labels[i], (t) => {
                c.labels[i] = t;
                changed();
              }),
              amount("Number", c.values, i),
            ],
            () => "",
            (i) => {
              c.labels.splice(i, 1);
              c.values.splice(i, 1);
            },
            (label) => {
              c.labels.push(label);
              c.values.push("");
            },
          ),
          remove("chart", "chart"),
        ),
      );
    for (const [key, name, list, legend] of [
      ["share", "share bar", "parts", "Share bar"],
      ["bars", "list", "rows", "List of rates"],
    ]) {
      const block = value[key];
      if (!block) continue;
      out.push(
        group(
          legend,
          typed("Title", block, "title"),
          typed("Unit", block, "unit"),
          amount(
            key === "share" ? "Total" : "Longest bar",
            block,
            key === "share" ? "total" : "max",
          ),
          typed("Note", block, "note", 2),
          ...rows(
            key,
            block[list],
            (r) => [typed("Label", r, "label"), amount("Number", r, "value")],
            () => ({ label: "", value: "" }),
            (i) => block[list].splice(i, 1),
            (r) => block[list].push(r),
          ),
          remove(key, name),
        ),
      );
    }

    const lines = [value.trend, ...(value.more_trends || [])].filter(Boolean);
    const drop = (i) => {
      const left = lines.filter((_, n) => n !== i);
      delete value.trend;
      delete value.more_trends;
      if (left.length) value.trend = left[0];
      if (left.length > 1) value.more_trends = left.slice(1);
    };
    // Chooses official series for a chart. Only the choice is kept: the figures are downloaded when it is published.
    const catalogue = ctx.store.officialSeries();
    const year = new Date().getFullYear();
    const picker = (heading, action, use) => {
      let first = catalogue[0].key,
        second = "",
        start = year - 5;
      const named = (list) => list.map((s) => [s.key, `${s.area}: ${s.label} (${s.unit})`]);
      const unit = (key) => catalogue.find((s) => s.key === key).unit;
      const beside = document.createElement("div");
      const offer = () => {
        second = "";
        const others = catalogue.filter((s) => s.key !== first && s.unit === unit(first));
        beside.replaceChildren(
          choice("Compare with (same unit)", [["", "Nothing"], ...named(others)], second, (v) => {
            second = v;
          }),
        );
      };
      const box = fold(
        heading,
        choice("Series", named(catalogue), first, (v) => {
          first = v;
          offer();
        }),
        beside,
        input("First year", String(start), (v) => (start = Number(v))),
        tools(
          button(action, () => {
            const keys = second ? [first, second] : [first];
            use({ origin: "official", official: { keys, start } });
          }),
        ),
      );
      offer();
      return box;
    };
    const chosen = (t) =>
      t.official.keys
        .map((k) => {
          const known = catalogue.find((s) => s.key === k);
          const [source, chart, code] = k.split(":");
          if (known) return known.label;
          return source === "owid" ? `Our World in Data, ${chart} (${code})` : k;
        })
        .join(" and ");
    const put = (chart) => {
      if (value.trend) value.more_trends = [chart];
      else value.trend = chart;
      redraw();
    };

    lines.forEach((t, i) => {
      const official = t.origin === "official";
      const own = official
        ? [
            note(`Official figures: ${chosen(t)}.`),
            amount("First year", t.official, "start"),
            note(
              t.series
                ? "They are downloaded from the source and cannot be typed. A new first year shows after you publish."
                : "This chart appears after you publish, when its figures are downloaded.",
            ),
          ]
        : [
            typed("Unit", t, "unit"),
            typed("Caption", t, "caption", 3),
            ...t.series.map((s) =>
              input(
                `${s.name}: one point per line, as date = number`,
                s.points.map((p) => `${p[0]} = ${p[1]}`).join("\n"),
                (text) => {
                  s.points = text
                    .split("\n")
                    .filter((line) => line.trim())
                    .map((line) => {
                      const at = line.lastIndexOf("=");
                      const y = line.slice(at + 1).trim();
                      const n = Number(y.replace(/,/g, ""));
                      return [
                        line.slice(0, at < 0 ? line.length : at).trim(),
                        at >= 0 && y && Number.isFinite(n) ? n : y,
                      ];
                    });
                  changed();
                },
                6,
              ),
            ),
          ];
      out.push(
        group(
          "Line chart",
          typed("Title", t, "title"),
          ...own,
          ...(catalogue.length
            ? [
                picker("Swap for official figures", "Use these figures", (chart) => {
                  if (value.trend === t) value.trend = chart;
                  else value.more_trends = [chart];
                  redraw();
                }),
              ]
            : []),
          tools(button("Remove this chart", () => redraw(drop(i)))),
        ),
      );
    });
    if (catalogue.length && lines.length < 2)
      out.push(picker("Add a line chart from official figures", "Add this chart", put));
    // Charts suggested when the article was processed, already downloaded, and any chart pasted by its link.
    const room = lines.length < 2;
    const same = (a, b) => JSON.stringify(a.official) === JSON.stringify(b.official);
    const ideas = ((art.visuals || {}).ideas || []).filter(
      (idea) => !lines.some((t) => same(t, idea.trend)),
    );
    if (ideas.length)
      out.push(
        group(
          "Suggested from Our World in Data and other sources",
          ...ideas.map((idea) => {
            const drawn = trendSeries(idea.trend);
            const preview = document.createElement("div");
            preview.innerHTML = trendLegend(drawn) + trendChart(idea.trend, drawn, true);
            return group(
              idea.trend.title,
              note(idea.why),
              preview,
              note(idea.trend.caption),
              tools(button("Add beside the chart", () => put(copy(idea.trend)), !room)),
            );
          }),
          ...(room ? [] : [note("Remove a line chart first: a page holds two.")]),
        ),
      );
    if (room) {
      let link = "",
        first = year - 15;
      const why = note("");
      out.push(
        fold(
          "Add a chart from an Our World in Data link",
          note("On their site, choose up to three countries, then copy the address of the page."),
          input("Chart address", "", (v) => (link = v)),
          input("First year", String(first), (v) => (first = Number(v))),
          tools(
            button("Add this chart", () => {
              const keys = owidKeys(link);
              if (keys.length) put({ origin: "official", official: { keys, start: first } });
              else
                why.textContent =
                  "That is not a chart address with one to three countries chosen, such as ourworldindata.org/grapher/life-expectancy?country=GBR~USA";
            }),
          ),
          why,
        ),
      );
    }
    return out;
  },

  questions(ctx, art, field, value, changed, redraw) {
    const cur = ctx.cur;
    const kinds = cur.config.question_kinds;
    const rules = ctx.store.questionRules();
    const types = cur.config.mcq_types;
    const skill = (key) => (cur.config.skills.find((s) => s.key === key) || { label: key }).label;
    const typed = (label, obj, key, rows) =>
      input(
        label,
        obj[key] || "",
        (t) => {
          obj[key] = t;
          changed();
        },
        rows,
      );
    // a list typed one line at a time
    const lines = (label, list, set) =>
      input(
        `${label} (one per line)`,
        list.join("\n"),
        (t) => {
          set(t.split("\n").filter((line) => line.trim()));
          changed();
        },
        4,
      );
    const picked = (label, options, obj, key) =>
      choice(label, options, obj[key] || "", (v) => {
        if (v) obj[key] = v;
        else delete obj[key];
        changed();
      });
    const points = (art.mapping || {}).points || [];
    const single = (q) => [
      picked(
        "Type",
        types.map((t) => [t.key, t.label]),
        q,
        "type",
      ),
      typed("Question", q, "prompt", 4),
      ...q.options.map((o) => typed(`Choice ${o.key}`, o, "text", 2)),
      picked(
        "Correct choice",
        KEYS.map((k) => [k, k]),
        q,
        "answer_key",
      ),
      typed("Explanation", q, "explanation", 4),
    ];
    const written = (q) => {
      const words = (rules[q.kind] || {}).command_words || [];
      return [
        ...(words.length > 1
          ? [
              picked(
                "Command word",
                words.map((w) => [w, w]),
                q,
                "command_word",
              ),
            ]
          : []),
        typed("Question", q, "prompt", 4),
        ...q.answer_guide.rows.map((r) =>
          lines(
            r.marks === null ? skill(r.skill) : `${skill(r.skill)}, ${r.marks} marks`,
            r.points,
            (list) => (r.points = list),
          ),
        ),
        lines("Notes for marking", q.answer_guide.notes || [], (list) => {
          if (list.length) q.answer_guide.notes = list;
          else delete q.answer_guide.notes;
        }),
        ...(q.model_answer ? [modelForm(q.model_answer)] : []),
      ];
    };
    const modelForm = (m) => {
      const tick = document.createElement("label");
      tick.className = "tick";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = m.checked;
      box.onchange = () => {
        m.checked = box.checked;
        changed();
      };
      tick.append(box, " I have read this and it is right. Students may see the paragraph.");
      return fold(
        "Model answer",
        note(
          "Only teachers see the full answer. If you reword the question and leave this as it is, it is marked not checked.",
        ),
        tick,
        ...m.full.map((p, i) =>
          group(
            `Part ${i + 1}`,
            typed("What this part does", p, "move"),
            typed("Answer", p, "text", 8),
            typed("Why it works", p, "why", 3),
          ),
        ),
        group(
          "Paragraph students improve",
          typed("Weaker paragraph", m.improve, "weak", 4),
          typed("Improved paragraph", m.improve, "stronger", 8),
          lines("The improvements", m.improve.changes, (list) => (m.improve.changes = list)),
        ),
      );
    };
    // single-answer questions are shown first on the page, so each sort moves only among its own
    const beside = (i, step) => {
      const j = i + step;
      return value[j] && (value[j].kind === "mcq") === (value[i].kind === "mcq");
    };
    const move = (i, step) => redraw(value.splice(i + step, 0, ...value.splice(i, 1)));
    const items = value.map((q, i) =>
      group(
        `Question ${i + 1}: ${(kinds[q.kind] || {}).label || q.kind}`,
        ...(q.kind === "mcq" ? single(q) : written(q)),
        ...(points.length
          ? [
              picked(
                "Spec point",
                [["", "Not set"], ...points.map((p) => [p, cur.pointText(p) || p])],
                q,
                "point",
              ),
            ]
          : []),
        tools(
          button("Move up", () => move(i, -1), !beside(i, -1)),
          button("Move down", () => move(i, 1), !beside(i, 1)),
          button("Remove question", () => redraw(value.splice(i, 1)), value.length === 1),
        ),
      ),
    );

    const add = (kind) => {
      const id = `q${1 + Math.max(0, ...value.map((q) => Number(q.id.slice(1)) || 0))}`;
      const about = rules[kind];
      const q =
        kind === "mcq"
          ? {
              id,
              kind,
              type: "knowledge",
              prompt: "",
              options: KEYS.map((key) => ({ key, text: "" })),
              answer_key: KEYS[0],
              explanation: "",
            }
          : {
              id,
              kind,
              command_word: about.command_words[0],
              prompt: "",
              answer_guide: {
                rows: about.skills.map((s) => ({
                  skill: s,
                  marks: about.split ? about.split.find((p) => p.skill === s).marks : null,
                  points: [],
                })),
              },
            };
      const after = value.map((x) => x.kind).lastIndexOf("mcq") + 1;
      redraw(value.splice(kind === "mcq" ? after : value.length, 0, q));
    };
    let wanted = "mcq";
    // without the rules (an older publish) only single-answer questions can be built
    const sorts = Object.entries(kinds)
      .filter(([key]) => key === "mcq" || rules[key])
      .map(([key, k]) => [key, k.label]);
    const count = (kind) => value.filter((q) => q.kind === kind).length;
    const unusual = Object.keys(kinds).some((k) => count(k) !== (USUAL[k] || 0));
    const usual = Object.entries(USUAL)
      .map(([k, n]) => `${n} \u00d7 ${(kinds[k] || {}).label || k}`)
      .join(", ");
    return [
      ...items,
      group(
        "Add a question",
        choice("Sort", sorts, wanted, (v) => (wanted = v)),
        tools(button("Add it", () => add(wanted))),
      ),
      ...(unusual
        ? [note(`The usual set is ${usual}. You can still publish a different one.`)]
        : []),
    ];
  },

  chain(ctx, art, field, value, changed, redraw, lists) {
    const concepts = lists.concepts;
    const terms = lists.key_terms.map((t) => t.term);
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
          newConcept(lists, m),
          choice("Key term", [["", "None"], ...terms.map((t) => [t, t])], m.term || "", (v) => {
            if (v) m.term = v;
            else delete m.term;
            redraw(); // to show that term's definition
          }),
          ...lists.key_terms
            .filter((t) => t.term === m.term)
            .map((t) => definitionBox(t, () => lists.changed("key_terms"))),
          findTerm(lists, m),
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
  const fields = {
    summary: ["summary", "why_it_matters"],
    chain: ["chain", "concepts", "key_terms"],
  }[which] || [which];
  const titles = {
    summary: "Edit the text",
    points: "Edit the points box",
    chain: "Edit the chain",
    evaluation: "Edit the evaluation",
    figures: "Edit the figures and charts",
    questions: "Edit the questions",
  };
  const hints = {
    summary: "Leave a blank line between paragraphs.",
    points: "",
    chain: "Highlights and diagrams move with their step.",
    evaluation: "Start each point with \u201cIt depends on\u201d and the general factor.",
    figures: "A figure that is not in the source is pointed out, so you can check it.",
    questions:
      "Marks follow the exam\u2019s split. Check any calculation yourself: it is not recalculated.",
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

  // The parts as they are being edited. The chain's highlights point at the concepts and key terms.
  const lists = { bank: new Map() };
  if (which === "chain") {
    const bank = document.createElement("datalist");
    bank.id = "termbank";
    dialog.appendChild(bank);
    ctx.store.termBank().then((found) => {
      lists.bank = found;
      bank.innerHTML = [...found.values()]
        .map((t) => `<option value="${esc(t.term)}"></option>`)
        .join("");
    });
  }

  const parts = fields.map((field) => {
    const el = document.createElement("div");
    dialog.querySelector(".parts").appendChild(el);
    const now = drafts.valueOf(published, field);
    let value, recheck, save;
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
          drawAll();
        }),
      );
      const err = document.createElement("p"),
        warn = document.createElement("p");
      err.className = "err";
      warn.className = "warn";
      let latest = 0;
      const check = async () => {
        const turn = ++latest;
        const found = problems(field, value, now, lists);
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
        if (field !== "chain" && lists.chain) parts.find((p) => p.field === "chain")?.recheck?.();
      };
      const redraw = () => {
        changed();
        const at = dialog.scrollTop;
        draw();
        dialog.scrollTop = at;
      };
      recheck = check;
      save = changed;
      const form = FORMS[field] || FORMS.paragraphs;
      el.replaceChildren(
        ...form(ctx, published, field, value, changed, redraw, lists),
        err,
        warn,
        stale,
      );
      check();
    };
    const load = () => {
      const draft = drafts.get(id, field);
      value = lists[field] = copy(draft ? draft.after : now);
    };
    load();
    return {
      field,
      load,
      draw: () => draw(),
      save: () => save(),
      recheck: () => recheck(),
    };
  });
  const drawAll = () => {
    const at = dialog.scrollTop;
    parts.forEach((p) => p.draw());
    dialog.scrollTop = at;
  };
  // One part changed from inside another, such as a definition typed beside its highlight.
  lists.changed = (field) => parts.find((p) => p.field === field).save();
  // Something was added or removed: keep every part and redraw them all.
  lists.commit = () => {
    parts.forEach((p) => p.save());
    drawAll();
  };
  drawAll();

  dialog.querySelector(".discard").onclick = () => {
    if (!confirm("Discard your draft of this part?")) return;
    parts.forEach(({ field, load }) => {
      drafts.discard(id, field);
      load();
    });
    drawAll();
  };
  // Closing by any route (the button or Escape) redraws the page with the draft on it.
  dialog.addEventListener("close", async () => {
    dialog.remove();
    await ctx.render();
    ctx.openSection(SECTION[which]);
  });
  dialog.showModal();
}
