// Teacher tools: status buttons, mapping editor, copy for lesson, print, and the review file.
// Changes are kept in this browser until they are published (see publish.js), or downloaded as a review file.
import { esc, safeUrl, fmtDate, plural } from "../util.js";
import * as publisher from "../publish.js";
import * as planner from "../planner.js";
import * as drafts from "../drafts.js";
import * as suggestions from "../suggestions.js";
import { currentRoute, suggestionsHref, plannerHref } from "../router.js";
import { openEditor } from "./editor.js";
import { openTeachers } from "./teachers.js";
import { newCopying, newFigures } from "../factcheck.js";

export const AGAIN = "econlens-again";
const BUTTON_CLASS = { approved: "good", flagged: "bad", archived: "bad" };

function lessonText(art, cur) {
  const m = art.mapping,
    out = [];
  out.push(`${art.meta.headline} (${art.meta.source}, ${fmtDate(art.meta.published)})`);
  if (safeUrl(art.meta.url)) out.push(art.meta.url);
  if (m) out.push(`${cur.label("specification")} ${cur.topicTitle(m.primary)}`);
  if (art.summary)
    out.push(`\n${cur.label("copy_summary")}\n` + art.summary.paragraphs.join("\n\n"));
  const terms = [...(art.key_terms || [])].sort((a, b) => a.term.localeCompare(b.term, "en-GB"));
  if (terms.length)
    out.push(
      `\n${cur.label("copy_terms")}\n` + terms.map((t) => `${t.term}: ${t.definition}`).join("\n"),
    );
  const qs = (art.questions || []).map((q, i) => {
    if (q.kind === "mcq")
      return `${i + 1}. ${q.prompt}\n` + q.options.map((o) => `   ${o.key}. ${o.text}`).join("\n");
    const k = cur.kind(q.kind);
    return `${k.label} (${plural(k.total_marks, cur.label("mark"))}): ${q.prompt}`;
  });
  if (qs.length) out.push(`\n${cur.label("copy_questions")}\n` + qs.join("\n\n"));
  if (art.discussion) out.push(`\n${cur.label("copy_discussion")}\n` + art.discussion.prompt);
  return out.join("\n");
}

function copyText(text, done) {
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      done(true);
    } catch (e) {
      done(false);
    }
    document.body.removeChild(ta);
  };
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(() => done(true), fallback);
  else fallback();
}

// A handout is the questions only, or the questions with their answers, printed without the rest of the page.
export function printHandout(art, cur, withAnswers) {
  const undo = [];
  const answers = [...document.querySelectorAll(".answer")];
  answers.forEach((a) => {
    undo.push([a, a.hidden]);
    a.hidden = !withAnswers;
  });
  if (withAnswers)
    document.querySelectorAll(".mcq").forEach((q) => {
      const ex = q.querySelector(".explain"),
        key = q.querySelector(`.opt[data-k="${q.dataset.answer}"]`),
        mk = key.querySelector(".mk");
      const before = [ex.hidden, ex.textContent, mk.textContent, key.className];
      ex.textContent = q.dataset.expl;
      ex.hidden = false;
      mk.textContent = cur.label("mcq_marker_correct");
      key.classList.add("correct");
      undo.push([q, before, ex, key, mk]);
    });
  document.body.dataset.handout = withAnswers ? "answers" : "questions";
  const done = () => {
    delete document.body.dataset.handout;
    undo.forEach((u) => {
      if (u.length === 2) u[0].hidden = u[1];
      else {
        const [, b, ex, key, mk] = u;
        ex.hidden = b[0];
        ex.textContent = b[1];
        mk.textContent = b[2];
        key.className = b[3];
      }
    });
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

// A part of an article as separate pieces of text, so that old and new can be compared piece by piece.
export function pieces(ctx, field, value) {
  if (field === "points")
    return [
      ...(value.title === null ? [] : [`Heading: ${value.title}`]),
      ...value.items.map((p) => `${p.label}: ${p.text}`),
    ];
  if (field === "key_terms") return value.map((t) => `${t.term}: ${t.definition}`);
  if (field === "figures")
    return [
      value.title,
      ...(value.facts || []).map((f) => `${f.value}: ${f.label}`),
      ...["chart", "share", "bars"].filter((k) => value[k]).map((k) => value[k].title),
      ...[value.trend, ...(value.more_trends || [])]
        .filter(Boolean)
        .map((c) =>
          c.official
            ? `Official chart: ${c.official.keys.join(", ")} from ${c.official.start}`
            : c.title,
        ),
    ];
  if (field === "questions")
    return value.map((q) =>
      [
        `Question ${q.id.replace(/^q/, "")}: ${q.prompt}`,
        ...(q.options || []).map(
          (o) => `${o.key}. ${o.text}${o.key === q.answer_key ? " (correct)" : ""}`,
        ),
        q.explanation,
        ...((q.answer_guide || {}).rows || []).map(
          (r) => `${r.skill.charAt(0).toUpperCase()}${r.skill.slice(1)}: ${r.points.join(" ")}`,
        ),
      ]
        .filter(Boolean)
        .join("\n"),
    );
  if (field === "evaluation") return value.map((p) => `${p.label}: ${p.text}`);
  if (field !== "chain") return value;
  return value.map((s) =>
    [
      s.title,
      s.text,
      s.theory.length ? `Highlighted: ${s.theory.map((m) => m.phrase).join(", ")}` : "",
      ...s.diagrams.map((d) => `Diagram: ${d.caption}`),
    ]
      .filter(Boolean)
      .join(" \u00b7 "),
  );
}

export function partName(ctx, field, value) {
  const heading = {
    summary: "summary_heading",
    why_it_matters: "why_heading",
    points: null,
    chain: "chain_heading",
    key_terms: "terms_heading",
    concepts: "concepts_heading",
    questions: "practice_heading",
    evaluation: "evaluation_heading",
    figures: null,
  }[field];
  return heading
    ? ctx.cur.label(heading)
    : field === "figures"
      ? "Figures"
      : value.title || "Points";
}

// Only the pieces that differ, old struck through and new beneath; and the new order if pieces moved.
function diffHtml(ctx, field, was, now) {
  const before = pieces(ctx, field, was),
    after = pieces(ctx, field, now);
  const only = (from, other, tag) =>
    from
      .filter((p) => !other.includes(p))
      .map((p) => `<${tag}>${esc(p)}</${tag}>`)
      .join("");
  const kept = (from, other) => from.filter((p) => other.includes(p)).join("\n");
  const moved =
    kept(before, after) === kept(after, before)
      ? ""
      : `New order:<ol>${after.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`;
  return only(before, after, "del") + only(after, before, "ins") + moved;
}

function textLine(ctx, entry, c) {
  return `<li><b>${esc(entry.headline)}</b><br>${esc(partName(ctx, c.field, c.after))}:${diffHtml(ctx, c.field, c.before, c.after)}</li>`;
}

// Where to read Claude's proposals: from the article they belong to, and one line on the overview.
function suggestionsHtml(ctx, art) {
  const line = (href, text) => `<p class="note"><a href="${href}">${text}</a></p>`;
  const published = art && ctx.store.publishedArticle(art.id);
  if (published)
    return suggestions
      .waiting(published)
      .map((one) =>
        line(
          suggestionsHref(art.id, one.field),
          `Claude suggests a change to: ${esc(partName(ctx, one.field, one.after))}. Compare`,
        ),
      )
      .join("");
  const route = currentRoute();
  if (route.name !== "teacher" || route.page) return "";
  const waiting = ctx.store.state.teacherIndex.articles.reduce(
    (n, e) => n + suggestions.openCount(e),
    0,
  );
  return waiting
    ? line(suggestionsHref(), `${plural(waiting, "suggestion")} from Claude. Open Suggestions`)
    : "";
}

// What is about to change, in words: headline, then old and new.
function changeLines(ctx) {
  const { store, cur } = ctx;
  const name = (field, value) =>
    field === "status"
      ? (cur.config.statuses.find((s) => s.key === value) || {}).label || value
      : cur.topicTitle(value) || value;
  return publisher.changes().map((c) => {
    const entry = store.state.teacherIndex.articles.find((e) => e.id === c.article);
    if (drafts.FIELDS.includes(c.field)) return textLine(ctx, entry, c);
    if (c.field === "suggestion")
      return `<li><b>${esc(entry.headline)}</b><br>Remove Claude\u2019s suggestion (${esc(c.before.field.replace(/_/g, " "))})</li>`;
    const what = c.field === "status" ? "Status" : "Main topic";
    return `<li><b>${esc(entry.headline)}</b><br>${what}: ${esc(name(c.field, c.before))} \u2192 ${esc(name(c.field, c.after))}</li>`;
  });
}

// Confirm before anything is sent; the first time on a device it also asks for the script address and code.
// A dialog for something that goes to the Google script, asking for its address and the teacher's code the first time.
function scriptDialog({ title, body, action, onOk, again, otherCode }) {
  const saved = publisher.settings();
  const dialog = document.createElement("dialog");
  dialog.className = "publish no-print";
  dialog.innerHTML =
    `<form><h2>${esc(title)}</h2>${body}` +
    (saved
      ? ""
      : `<label>Web app address<input name="url" type="url" required autocomplete="off" value="${esc(publisher.device()?.url || "")}"></label>` +
        '<label>Your publishing code<input name="code" type="password" required autocomplete="off"></label>') +
    '<p class="err" hidden></p><div class="row">' +
    (saved
      ? `<button class="linkbtn inline forget" type="button">${esc(otherCode)}</button>`
      : "") +
    '<button class="btn cancel" type="button">Cancel</button>' +
    `<button class="btn primary" type="submit">${esc(action)}</button></div></form>`;
  document.body.appendChild(dialog);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.querySelector(".cancel").onclick = () => dialog.close();
  const forget = dialog.querySelector(".forget");
  if (forget)
    forget.onclick = () => {
      publisher.forgetSettings();
      planner.reset();
      dialog.close();
      again();
    };
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (!saved) {
      const f = e.target.elements;
      const url = f.url.value.trim();
      if (!publisher.validAddress(url)) {
        const err = dialog.querySelector(".err");
        err.textContent = "The address starts https://script.google.com/ and ends /exec.";
        err.hidden = false;
        return;
      }
      publisher.saveSettings({ url, code: f.code.value.trim() });
    }
    dialog.close();
    onOk();
  };
  dialog.showModal();
  return dialog;
}

// Checks the reworded parts against their sources before asking the teacher to confirm.
async function confirmPublish(ctx) {
  const figures = [],
    copied = [];
  for (const c of publisher.changes().filter((x) => drafts.FIELDS.includes(x.field))) {
    await ctx.store.loadArticle(c.article);
    const published = ctx.store.publishedArticle(c.article);
    figures.push(...newFigures(published, c.field, c.after));
    copied.push(...(await newCopying(published, c.field, c.before, c.after)));
  }
  const body =
    `<ul class="changes">${changeLines(ctx).join("")}</ul>` +
    copied
      .map(
        (run) =>
          `<p class="err">Copied from the source: \u201c${esc(run)} \u2026\u201d. Reword it before publishing.</p>`,
      )
      .join("") +
    (figures.length
      ? `<label class="tick"><input type="checkbox" required> I have checked these figures, which were not found in the source: ${esc([...new Set(figures)].join(", "))}</label>`
      : "");
  const dialog = scriptDialog({
    otherCode: ctx.cur.label("planner_other_code"),
    title: "Publish",
    body,
    action: "Publish now",
    onOk: () => publisher.publish(),
    again: () => confirmPublish(ctx),
  });
  if (copied.length) dialog.querySelector('[type="submit"]').disabled = true;
}

async function syncDrafts(ctx) {
  if (await publisher.sync()) ctx.render();
}

export function askForTeachers(ctx) {
  if (publisher.settings()) return openTeachers();
  scriptDialog({
    otherCode: ctx.cur.label("planner_other_code"),
    title: ctx.cur.label("nav_teachers"),
    body: "<p>Choose who can publish changes.</p>",
    action: "Continue",
    onOk: openTeachers,
    again: () => askForTeachers(ctx),
  });
}

function askToSync(ctx) {
  if (publisher.settings()) return syncDrafts(ctx);
  scriptDialog({
    otherCode: ctx.cur.label("planner_other_code"),
    title: "Sync drafts",
    body: "<p>Brings your unpublished drafts together across your devices.</p>",
    action: "Sync",
    onOk: () => syncDrafts(ctx),
    again: () => askToSync(ctx),
  });
}

// Asks for the script's address and code on a device that has not got them yet, then draws the page again.
export function connectScript(ctx) {
  scriptDialog({
    otherCode: ctx.cur.label("planner_other_code"),
    title: ctx.cur.label("planner_connect"),
    body: `<p>${esc(ctx.cur.label("planner_connect_why"))}</p>`,
    action: "Continue",
    onOk: () => ctx.render(),
    again: () => connectScript(ctx),
  });
}

function progressHtml() {
  const p = publisher.current();
  if (!p) return "";
  const reasons = (p.reasons || []).map((r) => `<li>${esc(r)}</li>`).join("");
  return (
    `<div class="pubstate" role="status"><p class="note">${p.working ? '<span class="spin" aria-hidden="true"></span>' : ""}${esc(p.text)}` +
    (p.link && safeUrl(p.link)
      ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">See the job</a>`
      : "") +
    (p.reload ? ' <button class="linkbtn inline" id="pubreload">Reload</button>' : "") +
    "</p>" +
    (reasons ? `<ul class="note">${reasons}</ul>` : "") +
    "</div>"
  );
}

export function renderTeacherBar(ctx, art) {
  const bar = document.getElementById("teacherbar"),
    { store, cur } = ctx;
  if (!store.isTeacher()) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  publisher.onChange(() => renderTeacherBar(ctx, art));
  publisher.resume();
  planner.recognise();
  const changes = publisher.changes().length;
  let html = '<div class="in no-print"><div class="row"><b>Teacher view</b>';
  if (art) {
    html += cur.config.statuses
      .map(
        (s) =>
          `<button class="btn ${BUTTON_CLASS[s.key] || ""}" data-status="${esc(s.key)}">${esc(s.action)}</button>`,
      )
      .join("");
    if (art.mapping) {
      const topics = cur.topics.filter((t) => cur.pointsOf(t.id, art.mapping.points || []).length); // a main topic needs a tagged point in it
      html +=
        '<label>Edit mapping <select id="mapsel"><option value="">Choose a topic</option>' +
        cur.themes
          .map((t) => {
            const inTheme = topics.filter((s) => s.theme === t.id);
            return inTheme.length
              ? `<optgroup label="${esc(t.label + " " + t.name)}">` +
                  inTheme
                    .map(
                      (s) =>
                        `<option value="${esc(s.id)}"${s.id === art.mapping.primary ? " selected" : ""}>${esc(s.title)}</option>`,
                    )
                    .join("") +
                  "</optgroup>"
              : "";
          })
          .join("") +
        "</select></label>";
    }
    html +=
      (art.summary ? '<button class="btn" data-edit="summary">Edit summary</button>' : "") +
      (art.visuals
        ? '<button class="btn" data-edit="figures">Edit figures</button>' +
          '<button class="btn" data-edit="points">Edit viewpoints</button>'
        : "") +
      (art.theory
        ? '<button class="btn" data-edit="chain">Edit chain</button>' +
          '<button class="btn" data-edit="evaluation">Edit evaluation</button>'
        : "") +
      (drafts.get(art.id, "questions")
        ? '<button class="btn" id="undoqs">Undo question changes</button>'
        : "") +
      (art.questions ? '<button class="btn" data-edit="questions">Edit questions</button>' : "") +
      (safeUrl(art.meta.url)
        ? `<button class="btn" id="againbtn" data-owner>${esc(cur.label("story_again"))}</button>`
        : "") +
      '<button class="btn" id="copybtn">Copy for lesson</button><button class="btn" id="tprint">Print</button>' +
      '<button class="btn" id="hand-q">Handout: questions</button><button class="btn" id="hand-a">Handout: with answers</button>';
  }
  html += `<button class="linkbtn inline" id="syncbtn"${publisher.busy() ? " disabled" : ""}>Sync drafts</button>`;
  html += `<button class="linkbtn inline" id="teachersbtn" data-owner>${esc(cur.label("nav_teachers"))}</button>`;
  html += "</div>";
  if (changes) {
    html +=
      `<p class="note">${plural(changes, "change")} not yet published. ` +
      `<button class="btn primary" id="pubbtn"${publisher.busy() ? " disabled" : ""}>Publish</button> ` +
      (art && drafts.FIELDS.some((f) => drafts.get(art.id, f))
        ? "This page shows your draft. "
        : "") +
      (store.reviewCount()
        ? '<button class="linkbtn inline" id="dlreview">Download review file</button>, <button class="linkbtn inline" id="copyreview">copy it</button> or '
        : "") +
      '<button class="linkbtn inline" id="clearreview">clear local changes</button>.</p>';
  }
  html += suggestionsHtml(ctx, art) + progressHtml();
  bar.innerHTML = html + "</div>";
  bar.hidden = false;

  bar.querySelectorAll("[data-status]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.status === "archived" && !confirm(cur.label("discard_confirm"))) return;
      store.setReview(art.id, { status: b.dataset.status });
      ctx.render();
    };
  });
  const sel = document.getElementById("mapsel");
  if (sel)
    sel.onchange = () => {
      if (sel.value) {
        store.setReview(art.id, { primary: sel.value });
        ctx.render();
      }
    };
  const copy = document.getElementById("copybtn");
  if (copy)
    copy.onclick = () =>
      copyText(lessonText(art, cur), (ok) => {
        copy.textContent = ok ? "Copied" : "Copy failed";
        setTimeout(() => {
          copy.textContent = "Copy for lesson";
        }, 1800);
      });
  const p = document.getElementById("tprint");
  if (p) p.onclick = () => window.print();
  const hq = document.getElementById("hand-q"),
    ha = document.getElementById("hand-a");
  if (hq) hq.onclick = () => printHandout(art, cur, false);
  if (ha) ha.onclick = () => printHandout(art, cur, true);
  const again = document.getElementById("againbtn");
  if (again)
    again.onclick = () => {
      sessionStorage.setItem(AGAIN, art.meta.url); // the story page fills its box with this
      location.hash = plannerHref("stories");
    };
  const undo = document.getElementById("undoqs");
  if (undo)
    undo.onclick = () => {
      drafts.discard(art.id, "questions"); // the suggestion then shows again
      ctx.render();
    };
  bar.querySelectorAll("[data-edit]").forEach((b) => {
    b.onclick = () => openEditor(ctx, art.id, b.dataset.edit);
  });
  document.getElementById("teachersbtn").onclick = () => askForTeachers(ctx);
  document.getElementById("syncbtn").onclick = () => askToSync(ctx);
  const pub = document.getElementById("pubbtn");
  if (pub) pub.onclick = () => confirmPublish(ctx);
  const reload = document.getElementById("pubreload");
  if (reload) reload.onclick = () => location.reload();
  const cr = document.getElementById("copyreview");
  if (cr)
    cr.onclick = () =>
      copyText(store.reviewFileText(), (ok) => {
        cr.textContent = ok ? "copied" : "copy failed";
      });
  const dl = document.getElementById("dlreview");
  if (dl)
    dl.onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([store.reviewFileText()], { type: "application/json" }),
      );
      a.download = "review.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
  const clr = document.getElementById("clearreview");
  if (clr)
    clr.onclick = () => {
      if (confirm("Clear all changes saved in this browser, including drafts of text?")) {
        store.clearReview();
        drafts.clear();
        suggestions.clear();
        ctx.render();
      }
    };
}
