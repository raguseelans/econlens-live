// A tag's own page: what the term means, the articles that use it and the tags near it. Students see approved
// articles only; a teacher also sees the ones not yet published, marked with their status.
import { articleHref, homeHref, tagHref } from "../router.js";
import { esc, fmtDate } from "../util.js";

export async function renderTagPage(ctx, id) {
  const { cur, store } = ctx,
    app = document.getElementById("app"),
    tags = store.tags(),
    back = `<p><a href="${homeHref()}">&larr; ${esc(cur.label("nav_home"))}</a></p>`;
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);
  if (!Object.hasOwn(tags, id)) {
    app.innerHTML = `<div class="dash" style="padding-top:0">${back}</div>`;
    return;
  }
  const tag = tags[id];
  const theory = await store.loadTheory(id).catch(() => null);
  const articles = tag.articles.map((a) => store.entries().find((e) => e.id === a)).filter(Boolean);
  app.innerHTML =
    `<div class="dash tagpage">${back}<h1>${esc(tag.name)}</h1><p class="tagdef">${esc(tag.definition)}</p>` +
    `<p class="note">${esc(cur.label("tag_terms"))}: ${esc(tag.terms.join(", "))}</p>` +
    (theory
      ? `<p><a class="btn" href="#/t/${esc(id)}">${esc(cur.label("tag_theory"))}</a></p>`
      : "") +
    `<h2>${esc(cur.label("tag_articles"))}</h2><ul class="tagarticles">` +
    articles
      .map(
        (e) =>
          `<li><a href="${articleHref(e.id)}">${esc(e.headline)}</a>` +
          (store.isTeacher() && e.status !== "approved"
            ? `<span class="status ${esc(e.status)}">${esc(cur.status(e.status).label)}</span> `
            : "") +
          `<span class="note">${esc(cur.label("source_line", { source: e.source, date: fmtDate(e.published) }))}</span></li>`,
      )
      .join("") +
    "</ul>" +
    (tag.related.length
      ? `<h2>${esc(cur.label("tag_related"))}</h2><p class="tagrow">` +
        tag.related
          .filter((t) => Object.hasOwn(tags, t))
          .map((t) => `<a class="chip" href="${tagHref(t)}">${esc(tags[t].name)}</a>`)
          .join("") +
        "</p>"
      : "") +
    "</div>";
  document.title = `${tag.name} | ${cur.config.site.name}`;
}
