// The home page: search, filters and a card for each article. Cards are built from index entries only.
import { esc, fmtDate } from "../util.js";
import { articleHref } from "../router.js";
import { animateHome } from "../motion.js";

function statusOf(e, cur) {
  return e.relevant
    ? { cls: e.status, label: cur.status(e.status).label }
    : { cls: "notrel", label: cur.label("not_relevant") };
}

function haystack(e, cur) {
  return [
    e.headline,
    e.source,
    e.primary,
    cur.topicTitle(e.primary),
    ...(e.secondary || []),
    ...(e.keywords || []),
  ]
    .join(" ")
    .toLowerCase();
}

const WEEK = 7 * 24 * 3600 * 1000;
const isNew = (e) => !!e.published && Date.now() - Date.parse(e.published) < WEEK;

// Only the headline and topic show at rest, centred in the card. Hovering (or a first tap) lifts them and shows the
// theme, source, date and two lines of summary.
export function cardHtml(e, cur, teacher, lead) {
  const theme = e.relevant ? cur.themeOf(e.primary) : null;
  const st = statusOf(e, cur);
  let tags = "";
  // Review status is for teachers. Students only see a status when the article is marked not relevant.
  if (isNew(e)) tags += `<span class="newtag">${esc(cur.label("new_badge"))}</span>`;
  if (teacher || !e.relevant) tags += `<span class="status ${esc(st.cls)}">${esc(st.label)}</span>`;
  const body = e.summary
    ? `<p class="clamp">${esc(e.summary)}</p>`
    : e.reason
      ? `<p class="reason"><b>${esc(cur.label("why_not_relevant"))}</b> ${esc(e.reason)}</p>`
      : "";
  return (
    `<article class="pick${lead ? " lead" : ""}"${theme ? ` data-colour="${esc(theme.colour_key)}"` : ""}>` +
    (tags ? `<div class="tags">${tags}</div>` : "") +
    `<h2><a href="${articleHref(e.id)}">${esc(e.headline)}</a></h2>` +
    (theme ? `<p class="ptopic">${esc(cur.topicTitle(e.primary))}</p>` : "") +
    '<div class="more"><div>' +
    `<p class="meta">${theme ? `<b>${esc(theme.label)}</b> ` : ""}${esc(e.source)} &middot; ${esc(fmtDate(e.published))}</p>${body}` +
    "</div></div></article>"
  );
}

const month = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";

function timelineHtml(list, cur) {
  let last = null;
  const items = list
    .map((e) => {
      const theme = e.relevant ? cur.themeOf(e.primary) : null;
      const head =
        month(e.published) === last
          ? ""
          : `<h3 class="tl-month">${esc((last = month(e.published)))}</h3>`;
      return (
        head +
        `<a class="tl-entry" href="${articleHref(e.id)}"${theme ? ` data-colour="${esc(theme.colour_key)}"` : ""}>` +
        `<b>${esc(e.headline)}</b>` +
        (theme ? `<span class="ptopic">${esc(cur.topicTitle(e.primary))}</span>` : "") +
        `<small>${esc(e.source)} &middot; ${esc(fmtDate(e.published))}</small></a>`
      );
    })
    .join("");
  return `<svg class="tl-path" aria-hidden="true"><path fill="none"/></svg><span class="tl-dot" aria-hidden="true" hidden></span>${items}`;
}

// On a touch screen there is no hover: the first tap on a card shows its details, the second opens it.
function tapToReveal(box) {
  let touch = false;
  box.addEventListener("pointerdown", (e) => (touch = e.pointerType !== "mouse"));
  box.addEventListener("click", (e) => {
    const card = e.target.closest(".pick");
    if (!card || !touch || e.detail === 0 || card.classList.contains("open")) return;
    e.preventDefault();
    box.querySelectorAll(".pick").forEach((c) => c.classList.toggle("open", c === card));
  });
}

function renderCards(ctx) {
  const { cur, store } = ctx,
    f = store.state.filters,
    q = f.q.trim().toLowerCase();
  const list = store
    .entries()
    .filter((e) => {
      const theme = e.relevant ? cur.themeOf(e.primary) : null;
      if (f.theme && (!theme || String(theme.id) !== f.theme)) return false;
      if (f.source && e.source !== f.source) return false;
      if (f.status && statusOf(e, cur).label !== f.status) return false;
      if (
        f.topic &&
        !(e.relevant && (e.primary === f.topic || (e.secondary || []).includes(f.topic)))
      )
        return false;
      return !q || haystack(e, cur).includes(q);
    })
    .sort((a, b) => (b.published || "").localeCompare(a.published || ""));
  const active = !!(f.q || f.theme || f.source || f.status || f.topic);
  document.getElementById("count").textContent =
    (f.topic
      ? cur.label("filtered_by_topic", { title: cur.topicTitle(f.topic) }) + " \u00b7 "
      : "") +
    list.length +
    (list.length === 1 ? " article" : " articles");
  document.getElementById("filterline").hidden = !active;
  document.getElementById("cards").innerHTML = list.length
    ? list
        // With nothing searched or filtered, the newest article leads as a wider card.
        .map((e, i) => cardHtml(e, cur, ctx.isTeacher(), i === 0 && list.length > 2 && !active))
        .join("")
    : '<p class="empty" style="grid-column:1/-1">No articles match. Try clearing the search or filters.</p>';
  const history = document.getElementById("history");
  const timeline = document.getElementById("timeline");
  if (timeline) {
    history.hidden = !list.length;
    timeline.innerHTML = timelineHtml(list, cur);
  }
  animateHome([...document.querySelectorAll("#cards .pick")], timeline);
}

const options = (pairs, current, all) =>
  `<option value="">${all}</option>` +
  pairs
    .map(
      ([v, l]) =>
        `<option value="${esc(v)}"${String(v) === String(current) ? " selected" : ""}>${esc(l)}</option>`,
    )
    .join("");

export function renderHome(ctx) {
  const { cur, store } = ctx,
    f = store.state.filters,
    app = document.getElementById("app");
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);
  const statuses = store.isTeacher()
    ? [...cur.config.statuses.map((s) => s.label), cur.label("not_relevant")]
    : [];
  app.innerHTML =
    '<div class="dash home">' +
    (statuses.length
      ? '<div class="filters no-print">' +
        `<select id="fst" aria-label="Filter by status">${options(
          statuses.map((s) => [s, s]),
          f.status,
          "All statuses",
        )}</select></div>`
      : "") +
    '<div class="filterline no-print" id="filterline" hidden><p class="count" id="count"></p>' +
    `<button type="button" class="linkbtn" id="fclear">${esc(cur.label("clear_filters"))}</button></div>` +
    '<div class="picker" id="cards"></div>' +
    // Teachers have the article records instead of the timeline.
    (store.isTeacher()
      ? "</div>"
      : `<section class="history no-print" id="history" aria-labelledby="history-h"><h2 id="history-h">${esc(cur.label("timeline_heading"))}</h2>` +
        '<div class="timeline" id="timeline"></div></section></div>');
  tapToReveal(document.getElementById("cards"));
  const status = document.getElementById("fst");
  if (status)
    status.onchange = (e) => {
      store.setFilter("status", e.target.value);
      renderCards(ctx);
    };
  ctx.refreshCards = () => renderCards(ctx);
  document.getElementById("fclear").onclick = () => {
    store.state.filters = { q: "", theme: "", source: "", status: "", topic: "" };
    ctx.render();
  };
  renderCards(ctx);
  document.title = `${cur.config.site.name}: ${cur.config.site.home_title}`;
}
