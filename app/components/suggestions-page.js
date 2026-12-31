// The Suggestions page: what Claude proposes, listed on the left, with the suggested wording beside what is there now.
import { esc, plural } from "../util.js";
import { currentRoute, articleHref, suggestionsHref } from "../router.js";
import * as drafts from "../drafts.js";
import * as suggestions from "../suggestions.js";
import { isRewrite, sideOf, wordDiff } from "../worddiff.js";
import { teacherShell } from "./teacher-shell.js";
import { partName, pieces } from "./teacher.js";

const FILTERS = [
  ["all", "All", () => true],
  ["summary", "Summaries", (item) => item.s.field === "summary"],
  ["other", "Other parts", (item) => item.s.field !== "summary"],
];
// Answered since the page was opened, so that they stay listed and can be undone.
const answered = new Map(); // "article|field" -> {how, was, draft}
let filter = "all",
  selected = "";

const keyOf = (id, field) => `${id}|${field}`;

async function collect(store) {
  const entries = store.state.teacherIndex.articles.filter((e) => e.suggestions > 0);
  const lists = await Promise.all(
    entries.map(async (entry) => {
      try {
        await store.loadArticle(entry.id);
      } catch (e) {
        return null;
      }
      const published = store.publishedArticle(entry.id);
      const open = new Set(suggestions.waiting(published).map((s) => s.field));
      return (published.suggestions || [])
        .filter((s) => open.has(s.field) || answered.has(keyOf(entry.id, s.field)))
        .map((s) => ({
          entry,
          published,
          s,
          key: keyOf(entry.id, s.field),
          answer: open.has(s.field) ? null : answered.get(keyOf(entry.id, s.field)),
        }));
    }),
  );
  return { items: lists.flatMap((list) => list || []), failed: lists.includes(null) };
}

const marked = (runs) =>
  runs.map(([kind, text]) => (kind ? `<${kind}>${esc(text)}</${kind}>` : esc(text))).join("");

function columns(ctx, { published, s, answer }) {
  const was = answer ? answer.was : drafts.valueOf(published, s.field);
  const before = pieces(ctx, s.field, was),
    after = pieces(ctx, s.field, s.after);
  const oldText = before.filter((p) => !after.includes(p)).join("\n\n"),
    newText = after.filter((p) => !before.includes(p)).join("\n\n");
  const runs = wordDiff(oldText, newText);
  const rewrite = isRewrite(runs);
  const side = (text, mark, none) =>
    !text
      ? `<p class="snone">${none}</p>`
      : `<p>${rewrite ? esc(text) : marked(sideOf(runs, mark))}</p>`;
  const kept = (list, other) => list.filter((p) => other.includes(p));
  const moved = kept(before, after).join("\n") !== kept(after, before).join("\n");
  const unchanged = kept(after, before).length;
  return (
    '<div class="scols">' +
    `<section class="snew"><h3>Suggested</h3>${side(newText, "ins", "No new wording.")}` +
    (moved ? `<p>New order:</p><ol>${after.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>` : "") +
    "</section>" +
    `<section class="sold"><h3>Now</h3>${side(oldText, "del", "Nothing is replaced.")}</section></div>` +
    (unchanged
      ? `<p class="tnote">${plural(unchanged, "other piece")} unchanged, not shown.</p>`
      : "")
  );
}

function detail(ctx, item) {
  const { entry, published, s, answer } = item;
  const stale = !answer && !drafts.same(s.before, drafts.valueOf(published, s.field));
  return (
    `<article class="sdetail"><h2><a href="${articleHref(entry.id)}">${esc(entry.headline)}</a></h2>` +
    `<p class="spart">${esc(partName(ctx, s.field, s.after))}</p><p class="tnote">${esc(s.why)}</p>` +
    (stale
      ? '<p class="err">This part has been edited since. Using the suggestion would replace that edit.</p>'
      : "") +
    '<div class="sacts">' +
    (answer
      ? `<b>${answer.how === "used" ? "Used, as a draft" : "Rejected"}</b><button type="button" class="linkbtn" data-undo>Undo</button>`
      : '<button type="button" class="sgo" data-use>Use it</button><button type="button" class="linkbtn" data-reject>Reject</button>') +
    `</div>${columns(ctx, item)}</article>`
  );
}

export async function renderSuggestions(ctx, route) {
  const { store, cur } = ctx,
    app = document.getElementById("app");
  ctx.renderTeacherBar(null);
  document.title = `Suggestions | ${cur.config.site.name}`;
  const show = (html) =>
    teacherShell(ctx, app, "suggestions", "tmain", `<h1>Suggestions</h1>${html}`);
  if (route.id) selected = keyOf(route.id, route.field);
  show('<p class="tnote" role="status">Loading suggestions\u2026</p>');
  const here = () => {
    const now = currentRoute();
    return now.name === "teacher" && now.page === "suggestions";
  };

  const draw = async () => {
    const { items, failed } = await collect(store);
    if (!here()) return; // the reader moved on while it loaded
    const fits = FILTERS.find(([id]) => id === filter)[2];
    const list = items.filter(fits);
    const current = list.find((i) => i.key === selected) || list[0];
    selected = current ? current.key : "";
    const waiting = items.filter((i) => !i.answer).length;
    show(
      `<p class="tnote" role="status">${waiting ? `${plural(waiting, "change")} waiting from Claude` : "No suggestions are waiting."}</p>` +
        (failed
          ? '<p class="err">Some articles could not be loaded. Refresh to try again.</p>'
          : "") +
        (items.length
          ? `<div class="sfilters">${FILTERS.map(([id, name]) => `<button type="button" data-filter="${id}" aria-pressed="${id === filter}">${name}</button>`).join("")}</div>` +
            '<div class="sinbox"><ul class="slist">' +
            list
              .map(
                (i) =>
                  `<li><button type="button" data-key="${esc(i.key)}" aria-current="${i === current}"><b>${esc(i.entry.headline)}</b>` +
                  `<span>${esc(partName(ctx, i.s.field, i.s.after))}${i.answer ? ` \u00b7 ${i.answer.how}` : ""}</span></button></li>`,
              )
              .join("") +
            "</ul>" +
            (current ? detail(ctx, current) : '<p class="tnote">Nothing of this kind.</p>') +
            "</div>"
          : ""),
    );
    bind(current);
  };

  // draw again after a choice, keeping the list where it was and the keyboard on the same control
  const redraw = async (focus) => {
    const scrolled = app.querySelector(".slist")?.scrollTop || 0;
    await draw();
    const list = app.querySelector(".slist");
    if (list) list.scrollTop = scrolled;
    app.querySelector(focus)?.focus({ preventScroll: true });
  };

  const bind = (current) => {
    app.querySelectorAll("[data-filter]").forEach((b) => {
      b.onclick = () => {
        filter = b.dataset.filter;
        redraw(`[data-filter="${filter}"]`);
      };
    });
    app.querySelectorAll("[data-key]").forEach((b) => {
      b.onclick = () => {
        selected = b.dataset.key;
        history.replaceState(history.state, "", suggestionsHref(...selected.split("|")));
        redraw('[data-key][aria-current="true"]');
      };
    });
    if (!current) return;
    const { entry, published, s, key } = current;
    const answer = (how) => {
      answered.set(key, {
        how,
        was: drafts.valueOf(published, s.field),
        draft: drafts.get(entry.id, s.field),
      });
      if (how === "used") suggestions.use(entry.id, published, s);
      else suggestions.reject(entry.id, s);
      redraw("[data-undo]");
    };
    const on = (selector, act) => {
      const button = app.querySelector(selector);
      if (button) button.onclick = act;
    };
    on("[data-use]", () => answer("used"));
    on("[data-reject]", () => answer("rejected"));
    on("[data-undo]", () => {
      const { how, draft } = answered.get(key);
      answered.delete(key);
      suggestions.forget(entry.id, s.field);
      if (how === "used") {
        if (draft) drafts.set(entry.id, s.field, draft.before, draft.after);
        else drafts.discard(entry.id, s.field);
      }
      redraw("[data-use]");
    });
  };

  await draw();
}
