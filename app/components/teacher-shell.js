// The side menu of the teacher section, around whichever of its pages is showing.
import { esc } from "../util.js";
import { plannerHref, recordsHref, suggestionsHref, teacherHref } from "../router.js";
import { openCount } from "../suggestions.js";
import { askForTeachers } from "./teacher.js";

export function teacherShell(ctx, app, current, className, html) {
  const { cur } = ctx;
  const link = (name, href, key, owner = "") =>
    `<a href="${href}"${owner}${current === name ? ' aria-current="page"' : ""}>${esc(cur.label(key))}</a>`;
  const waiting = ctx.store.state.teacherIndex.articles.reduce((n, e) => n + openCount(e), 0);
  app.innerHTML =
    '<div class="tshell">' +
    `<nav class="tside no-print" aria-label="${esc(cur.label("nav_teacher_menu"))}">` +
    link("teacher", teacherHref(), "nav_overview") +
    `<p>${esc(cur.label("nav_group_content"))}</p>` +
    link("records", recordsHref(), "nav_records") +
    `<a href="${suggestionsHref()}" class="tsugg"${current === "suggestions" ? ' aria-current="page"' : ""}>Suggestions` +
    (waiting ? `<span class="tpill">${waiting}</span>` : "") +
    "</a>" +
    `<p data-owner>${esc(cur.label("nav_group_manage"))}</p>` +
    link("stories", plannerHref("stories"), "nav_stories", " data-owner") +
    link("projects", plannerHref("projects"), "nav_projects", " data-owner") +
    link("todo", plannerHref("todo"), "nav_todo", " data-owner") +
    `<button type="button" id="tside-teachers" data-owner>${esc(cur.label("nav_teachers"))}</button>` +
    `</nav><div class="${className}">${html}</div></div>`;
  app.querySelector("#tside-teachers").onclick = () => askForTeachers(ctx);
  // On a phone the menu scrolls sideways; keep the current page in view.
  const side = app.querySelector(".tside"),
    on = side.querySelector('[aria-current="page"]');
  if (on && side.scrollWidth > side.clientWidth)
    side.scrollLeft += on.getBoundingClientRect().left - side.getBoundingClientRect().left - 16;
}
