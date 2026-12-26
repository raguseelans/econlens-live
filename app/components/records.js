// The article records page (teachers only): a list of every article, and for each one its history and
// the steps that made it. It draws the blocks it is given and knows nothing about what they mean.
import { esc, fmtDate } from "../util.js";
import { articleHref, currentRoute, recordsHref } from "../router.js";
import { teacherShell } from "./teacher-shell.js";

const view = { q: "", status: "" };
const lane = (cur, key) =>
  ({ you: cur.label("records_you"), claude: cur.label("records_claude") })[key] ||
  cur.label("records_code");

const heading = (cur, title) =>
  `<div class="intro"><h1>${esc(title)}</h1><p>${esc(cur.label("records_intro"))}</p></div>`;

const themeAttr = (cur, id) => {
  const theme = cur.themeOf(id);
  return theme ? ` data-colour="${esc(theme.colour_key)}"` : "";
};

const statusTag = (cur, key) =>
  `<span class="status ${esc(key)}">${esc(cur.status(key).label)}</span>`;

function block(b) {
  if (b.h) return `<h4>${esc(b.h)}</h4>`;
  if (b.p) return `<p>${esc(b.p)}</p>`;
  if (b.list) return `<ul>${b.list.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`;
  if (b.rows)
    return `<dl>${b.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  if (b.link && /^https?:\/\//.test(b.link))
    return `<p><a href="${esc(b.link)}" rel="noopener">${esc(b.link)}</a></p>`;
  if (b.change) {
    const c = b.change;
    return (
      `<div class="rec-change"><code>${esc(c.path)}</code>` +
      (c.before ? `<p><del>${esc(c.before)}</del></p>` : "") +
      (c.after ? `<p><ins>${esc(c.after)}</ins></p>` : "") +
      `<small>${esc(c.reason)}</small></div>`
    );
  }
  return "";
}

function listHtml(ctx, data) {
  const { cur } = ctx;
  const statuses = cur.config.statuses
    .map(
      (s) =>
        `<option value="${esc(s.key)}"${s.key === view.status ? " selected" : ""}>${esc(s.label)}</option>`,
    )
    .join("");
  return (
    heading(cur, cur.label("nav_records")) +
    (data.partial ? `<p class="rec-warn">${esc(cur.label("records_partial"))}</p>` : "") +
    '<div class="filters no-print">' +
    `<input id="rq" type="search" value="${esc(view.q)}" placeholder="${esc(cur.label("records_search"))}" aria-label="${esc(cur.label("records_search"))}">` +
    `<select id="rs" aria-label="${esc(cur.label("records_all_statuses"))}"><option value="">${esc(cur.label("records_all_statuses"))}</option>${statuses}</select></div>` +
    '<div id="reclist"></div>'
  );
}

function entries(ctx, data) {
  const { cur } = ctx,
    q = view.q.trim().toLowerCase();
  const list = data.articles.filter(
    (a) =>
      (!view.status || a.status === view.status) &&
      (!q || `${a.headline} ${cur.topicTitle(a.primary)}`.toLowerCase().includes(q)),
  );
  if (!list.length) return `<p class="empty">${esc(cur.label("records_none"))}</p>`;
  return list
    .map((a) => {
      const last = a.changes.length ? a.changes[a.changes.length - 1] : null;
      return (
        `<a class="rec-entry" href="${recordsHref(a.id)}"${themeAttr(cur, a.primary)}>` +
        `${statusTag(cur, a.status)}<b>${esc(a.headline)}</b>` +
        `<span class="ptopic">${esc(cur.topicTitle(a.primary))}</span>` +
        `<small>${esc(a.source)} &middot; ${esc(fmtDate(a.published))}` +
        (last ? ` &middot; ${esc(last.title)}, ${esc(fmtDate(last.date))}` : "") +
        "</small></a>"
      );
    })
    .join("");
}

function articleHtml(ctx, a) {
  const { cur } = ctx;
  const history = a.changes
    .map(
      (c) =>
        `<li><time datetime="${esc(c.date)}">${esc(fmtDate(c.date))}</time>` +
        `<div><b>${esc(c.title)}</b><small>${esc(c.detail)}</small></div></li>`,
    )
    .join("");
  const steps = a.steps
    .map(
      (s, i) =>
        `<li class="rec-step rec-${esc(s.lane)}"><h3><span class="rec-num">${i + 1}</span>${esc(s.title)}</h3>` +
        `<p class="rec-tags"><span class="rec-lane">${esc(lane(cur, s.lane))}</span>` +
        (s.kept ? "" : `<span class="rec-lost">${esc(cur.label("records_not_kept"))}</span>`) +
        `</p>${s.blocks.map(block).join("")}</li>`,
    )
    .join("");
  return (
    `<nav class="no-print"><a class="back" href="${recordsHref()}">&larr; ${esc(cur.label("records_back"))}</a></nav>` +
    `<div class="intro"${themeAttr(cur, a.primary)}><span class="ptopic">${esc(cur.topicTitle(a.primary))}</span>` +
    `<h1>${esc(a.headline)}</h1><p>${statusTag(cur, a.status)} ${esc(a.source)} &middot; ${esc(fmtDate(a.published))}</p>` +
    `<p><a href="${articleHref(a.id)}">${esc(cur.label("records_open"))}</a></p></div>` +
    `<section><h2>${esc(cur.label("records_history"))}</h2><ol class="rec-history">${history}</ol></section>` +
    `<section><h2>${esc(cur.label("records_workflow"))}</h2><ol class="rec-steps">${steps}</ol></section>`
  );
}

export async function renderRecords(ctx, id) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  ctx.renderTeacherBar(null);
  document.title = `${cur.label("nav_records")} | ${cur.config.site.name}`;
  const wrap = (html) => {
    if (store.isTeacher()) teacherShell(ctx, app, "records", "records", html);
    else app.innerHTML = `<div class="dash records">${html}</div>`;
  };

  if (!store.isTeacher()) {
    wrap(
      heading(cur, cur.label("nav_records")) +
        `<p class="empty">${esc(cur.label("records_login"))}</p>` +
        `<button type="button" class="btn primary" id="reclogin">${esc(cur.label("records_login_button"))}</button>`,
    );
    app.querySelector("#reclogin").onclick = () => {
      document.getElementById("login").showModal();
      document.getElementById("pw").focus();
    };
    return;
  }

  let data;
  try {
    data = await store.loadRecords();
  } catch (e) {
    wrap(`<p class="empty">${esc(cur.label("records_missing"))}</p>`);
    return;
  }
  if (currentRoute().name !== "records") return; // the reader moved on while it loaded

  const article = id && data.articles.find((a) => a.id === id);
  if (article) {
    wrap(articleHtml(ctx, article));
    return;
  }
  wrap(listHtml(ctx, data));
  const draw = () => (app.querySelector("#reclist").innerHTML = entries(ctx, data));
  app.querySelector("#rq").oninput = (e) => {
    view.q = e.target.value;
    draw();
  };
  app.querySelector("#rs").onchange = (e) => {
    view.status = e.target.value;
    draw();
  };
  draw();
}
