// A theory page: one idea, with diagrams, examples from around the world and the news stories that use it.
import { esc, safeUrl } from "../util.js";
import { diagramHtml, mountDiagrams } from "../diagrams/index.js";
import { cardHtml } from "./home.js";

function sectionHtml(s, cur) {
  const figures = (s.diagrams || []).map((id) => diagramHtml(id, cur)).join("");
  return (
    `<h2>${esc(s.heading)}</h2>` +
    (s.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("") +
    (s.bullets ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "") +
    (figures ? `<div class="dggrid">${figures}</div>` : "")
  );
}

function exampleHtml(e, cur) {
  const sources = e.sources
    .map(
      (s) =>
        `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.name)}</a>`,
    )
    .join(", ");
  return (
    `<article class="tp-example"><p class="tp-place">${esc(e.place)}</p><h3>${esc(e.title)}</h3>` +
    `<p>${esc(e.text)}</p><p class="tp-source">${esc(cur.label("tp_source"))} ${sources}</p></article>`
  );
}

export async function renderTheoryPage(ctx, id) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);
  const page = await store.loadTheory(id);
  if (!page) {
    app.innerHTML = `<div class="dash" style="padding-top:0"><p class="empty">${esc(cur.label("tp_missing"))}</p></div>`;
    return;
  }
  const news = store.entries().filter((e) => e.relevant && (e.concepts || []).includes(id));
  app.innerHTML =
    `<div class="dash tpage" style="padding-top:0"><div class="intro"><h1>${esc(page.name)}</h1><p>${esc(page.intro)}</p></div>` +
    page.sections.map((s) => sectionHtml(s, cur)).join("") +
    `<h2>${esc(cur.label("tp_examples"))}</h2>` +
    page.examples.map((e) => exampleHtml(e, cur)).join("") +
    (news.length
      ? `<h2>${esc(cur.label("tp_news"))}</h2><div class="picker">${news.map((e) => cardHtml(e, cur, ctx.isTeacher(), false)).join("")}</div>`
      : "") +
    "</div>";
  mountDiagrams(app, cur);
  document.title = `${page.name} | ${cur.config.site.name}`;
}
