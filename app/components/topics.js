// The topics page: every theme and topic with the number of articles tagged to it.
// Choosing a topic sets the topic filter and opens the article list.
import { esc } from "../util.js";
import { homeHref } from "../router.js";

const tagged = (e, id) => e.relevant && (e.primary === id || (e.secondary || []).includes(id));

export function renderTopics(ctx) {
  const { cur, store } = ctx,
    app = document.getElementById("app"),
    list = store.entries();
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);

  const themes = cur.themes
    .map((t) => {
      const topics = cur.topics
        .filter((s) => s.theme === t.id)
        .map((s) => ({ s, n: list.filter((e) => tagged(e, s.id)).length }));
      return { t, topics };
    })
    .filter((x) => x.topics.length);

  const row = ({ s, n }) => {
    const count =
      n === 1 ? cur.label("topic_one_article") : cur.label("topic_many_articles", { n });
    // Topics with no articles stay one quiet line; the "no articles" wording is there for screen readers only.
    const inner = `<span class="stitle">${esc(s.title)}</span><span class="scount${n ? "" : " vh"}">${esc(n ? count : cur.label("topic_no_articles"))}</span>`;
    return n
      ? `<li><a class="topicrow" href="${homeHref()}" data-topic="${esc(s.id)}">${inner}</a></li>`
      : `<li><span class="topicrow empty">${inner}</span></li>`;
  };

  app.innerHTML =
    `<div class="dash" style="padding-top:0"><nav class="no-print"><a class="back" href="${homeHref()}">&larr; ${esc(cur.label("back_list"))}</a></nav>` +
    `<div class="intro"><h1>${esc(cur.label("topic_page_title"))}</h1><p>${esc(cur.label("topic_page_intro"))}</p></div>` +
    themes
      .map(
        ({ t, topics }) =>
          `<details class="topictheme" data-colour="${esc(t.colour_key)}">` + // every theme starts closed
          `<summary><b>${esc(t.label)}</b> ${esc(t.name)}</summary><ul class="topiclist">${topics.map(row).join("")}</ul></details>`,
      )
      .join("") +
    "</div>";
  app.querySelectorAll("a.topicrow").forEach((a) => {
    a.onclick = () => {
      store.setFilter("topic", a.dataset.topic);
    };
  });
  // Printing shows every theme open, as it does for the sections of an article.
  const menus = [...app.querySelectorAll("details.topictheme")];
  let was = [];
  window.onbeforeprint = () => {
    was = menus.map((d) => d.open);
    menus.forEach((d) => (d.open = true));
  };
  window.onafterprint = () => menus.forEach((d, i) => (d.open = was[i] || false));
  document.title = `${cur.label("topic_page_title")} | ${cur.config.site.name}`;
}
