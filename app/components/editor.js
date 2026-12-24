// The teacher's editor for an article's summary and "why it matters". Typing saves a draft on this device; nothing
// reaches the database until it is published.
import { esc } from "../util.js";
import * as drafts from "../drafts.js";

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const numbers = (text) => (text.match(NUMBER) || []).map((n) => Number(n.replace(/,/g, "")));

// Figures in the new wording that appear nowhere in the article as published. The source text is not available, so
// the teacher has to check these.
function newNumbers(published, after) {
  const had = new Set(numbers(JSON.stringify(published)));
  return [...new Set(numbers(after.join(" ")))].filter((n) => !had.has(n) && n > 10);
}

export function openEditor(ctx, id) {
  const published = ctx.store.publishedArticle(id);
  const headings = {
    summary: ctx.cur.label("summary_heading"),
    why_it_matters: ctx.cur.label("why_heading"),
  };
  const dialog = document.createElement("dialog");
  dialog.className = "editor no-print";
  dialog.innerHTML =
    '<form method="dialog"><h2>Edit the text</h2>' +
    '<p class="hint">Leave a blank line between paragraphs. Your draft is saved on this device as you type.</p>' +
    drafts.TEXT_FIELDS.map(
      (f) =>
        `<div class="field" data-field="${f}"><label for="ed-${f}">${esc(headings[f])}</label>` +
        `<textarea id="ed-${f}" rows="${f === "summary" ? 8 : 4}"></textarea><p class="err" hidden></p><p class="warn" hidden></p>` +
        '<p class="stale" hidden>The published text has changed since you started this draft. ' +
        '<button type="button" class="linkbtn inline keep">Keep my draft</button> or ' +
        '<button type="button" class="linkbtn inline drop">use the published text</button>.</p></div>',
    ).join("") +
    '<div class="row"><button type="button" class="linkbtn inline discard">Discard my draft</button>' +
    '<button class="btn primary">Show on the page</button></div></form>';
  document.body.appendChild(dialog);

  const fields = drafts.TEXT_FIELDS.map((field) => {
    const el = dialog.querySelector(`[data-field="${field}"]`);
    const box = el.querySelector("textarea"),
      err = el.querySelector(".err"),
      warn = el.querySelector(".warn"),
      stale = el.querySelector(".stale");
    const now = drafts.paragraphsOf(published, field);
    const fill = () => {
      const d = drafts.get(id, field);
      box.value = (d ? d.after : now).join("\n\n");
      stale.hidden = !d || JSON.stringify(d.before) === JSON.stringify(now);
      check();
    };
    const check = () => {
      const after = drafts.toParagraphs(box.value);
      err.textContent = !after.length
        ? "This cannot be empty, so it will not be saved."
        : /\b(?:the|this) (?:news )?article\b(?!\s+\d)/i.test(after.join(" "))
          ? "Write about the event itself, not about \u201cthe article\u201d. Publishing will be refused."
          : "";
      err.hidden = !err.textContent;
      const added = newNumbers(published, after);
      warn.textContent = added.length
        ? `New figures to check against the source: ${added.join(", ")}`
        : "";
      warn.hidden = !warn.textContent;
    };
    box.oninput = () => {
      const after = drafts.toParagraphs(box.value);
      const d = drafts.get(id, field);
      if (after.length && drafts.set(id, field, d ? d.before : now, after) === false) {
        err.textContent = "This browser will not keep the draft. Publish before closing the page.";
        err.hidden = false;
        return;
      }
      check();
    };
    el.querySelector(".keep").onclick = () => {
      drafts.set(id, field, now, drafts.get(id, field).after);
      fill();
    };
    el.querySelector(".drop").onclick = () => {
      drafts.discard(id, field);
      fill();
    };
    fill();
    return { field, fill };
  });

  dialog.querySelector(".discard").onclick = () => {
    if (!confirm("Discard your draft of this article?")) return;
    fields.forEach(({ field, fill }) => {
      drafts.discard(id, field);
      fill();
    });
  };
  // Closing by any route (the button or Escape) redraws the page with the draft on it.
  dialog.addEventListener("close", async () => {
    dialog.remove();
    await ctx.render();
    ctx.openSection("sec-summary");
  });
  dialog.showModal();
}
