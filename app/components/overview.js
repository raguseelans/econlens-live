// The teacher overview: what is waiting for a decision, then how the content stands. The facts come from
// teacher/dashboard.enc; this file only draws them and passes decisions on to the store.
import { esc, fmtDate } from "../util.js";
import { articleHref, currentRoute, plannerHref } from "../router.js";
import * as planner from "../planner.js";
import { taskRow } from "./planner-pages.js";
import { drawGoals } from "./goals.js";
import { connectScript } from "./teacher.js";
import { teacherShell } from "./teacher-shell.js";

const FIRST = 5; // how much of the queue shows before "Show all"
const view = { all: false, topic: "" };

const card = (title, note, body) =>
  `<section class="tcard"><header><h3>${esc(title)}</h3><span>${esc(note)}</span></header>${body}</section>`;

function queueHtml(ctx, waiting) {
  const { cur } = ctx;
  if (!waiting.length) return `<p class="empty">${esc(cur.label("overview_none"))}</p>`;
  const actions = cur.config.statuses.filter((s) => s.key !== "pending");
  const rows = (view.all ? waiting : waiting.slice(0, FIRST)).map(
    (a) =>
      `<li><div><b>${esc(a.headline)}</b><small>${esc(a.source)} &middot; ${esc(cur.topicTitle(a.topic) || "")}` +
      ` &middot; ${esc(cur.label("overview_added", { date: fmtDate(a.added) }))}</small></div>` +
      `<div class="tbtns"><a class="btn" href="${articleHref(a.id)}">${esc(cur.label("overview_open"))}</a>` +
      actions
        .map(
          (s) =>
            `<button type="button" class="btn ${s.key === "approved" ? "good" : "bad"}" data-id="${esc(a.id)}" data-set="${esc(s.key)}">${esc(s.action)}</button>`,
        )
        .join("") +
      "</div></li>",
  );
  const more =
    !view.all && waiting.length > FIRST
      ? `<button type="button" class="linkbtn inline" id="tq-all">${esc(cur.label("overview_all", { n: waiting.length }))}</button>`
      : "";
  return `<ul class="tqueue">${rows.join("")}</ul>${more}`;
}

function coverageHtml(ctx, data) {
  const { cur } = ctx;
  const rows = data.coverage.map((row) => {
    const theme = cur.themes.find((t) => t.id === row.theme);
    const cells = row.topics.map((t) => {
      const text = cur.label("overview_topic", { ...t, title: cur.topicTitle(t.id) });
      const level = t.points ? Math.ceil((t.covered / t.points) * 3) : 0;
      return `<button type="button" class="tcell l${level}" data-topic="${esc(text)}" aria-label="${esc(text)}" title="${esc(text)}"></button>`;
    });
    return `<div class="tcov"><b>${esc(theme.label)}</b><div>${cells.join("")}</div></div>`;
  });
  return (
    rows.join("") +
    `<p class="tnote" id="tcov-note" role="status">${esc(view.topic || cur.label("overview_coverage_key"))}</p>`
  );
}

function pageHtml(ctx, data) {
  const { cur, store } = ctx,
    counts = data.counts;
  // an article already decided on this device leaves the queue before it is published
  const waiting = data.queue.filter((a) => {
    const chosen = (store.state.review[a.id] || {}).status;
    return !chosen || chosen === "pending";
  });
  const statuses = cur.config.statuses;
  const stats = [
    [counts.total, cur.label("overview_total")],
    ...statuses.map((s) => [counts[s.key], s.label]),
  ];
  return (
    `<h1>${esc(cur.label("nav_overview"))}</h1>` +
    `<h2>${esc(cur.label("overview_needs_you"))}</h2>` +
    '<div id="tnext"></div>' +
    card(
      cur.label("overview_review"),
      cur.label("overview_waiting", { n: waiting.length }),
      queueHtml(ctx, waiting),
    ) +
    `<h2>${esc(cur.label("overview_progress"))}</h2>` +
    `<div class="tstats">${stats.map(([n, l]) => `<div class="tcard"><b>${esc(String(n))}</b><span>${esc(l)}</span></div>`).join("")}</div>` +
    '<div id="tgoals"></div>' +
    card(
      cur.label("overview_status"),
      cur.label("overview_as_published"),
      `<div class="tsplit" aria-hidden="true">${statuses
        .filter((s) => counts[s.key])
        .map((s) => `<i class="${esc(s.key)}" style="flex:${Number(counts[s.key])}"></i>`)
        .join(
          "",
        )}</div><p class="tnote">${statuses.map((s) => `${esc(s.label)} ${Number(counts[s.key])}`).join(" &middot; ")}</p>`,
    ) +
    card(cur.label("overview_coverage"), "", coverageHtml(ctx, data))
  );
}

// What stands in for the owner's cards when they cannot be shown: a button to connect this device, or what went
// wrong and a way to try again, or to use another code if the script says this one is not the owner's.
function drawUnavailable(ctx, slot) {
  const { cur } = ctx,
    state = planner.state();
  const connect = !planner.connected();
  if (!connect && !state.problem) return (slot.innerHTML = "");
  const button = connect
    ? "planner_connect"
    : state.refused
      ? "planner_other_code"
      : "planner_retry";
  slot.innerHTML = card(
    cur.label("overview_private"),
    "",
    (state.problem ? `<p class="err">${esc(state.problem)}</p>` : "") +
      (connect ? `<p>${esc(cur.label("overview_connect_why"))}</p>` : "") +
      `<button type="button" class="btn primary" id="tfix">${esc(cur.label(button))}</button>`,
  );
  slot.querySelector("#tfix").onclick = () => {
    if (connect) return connectScript(ctx);
    if (!state.refused) return planner.refresh();
    planner.forget();
    ctx.render();
  };
}

// The owner's next few to-dos and goals.
function ownerCards(ctx, app, data) {
  const { cur } = ctx;
  const draw = () => {
    const slot = app.querySelector("#tnext"),
      goals = app.querySelector("#tgoals");
    if (!slot) return;
    if (!planner.state().loaded) return drawUnavailable(ctx, slot);
    drawGoals(cur, data, goals, card);
    const open = planner.tasks().filter(([, task]) => !task.done);
    slot.innerHTML = card(
      cur.label("overview_tasks"),
      "",
      (open.length
        ? `<ul class="tqueue">${open
            .slice(0, 3)
            .map((row) => taskRow(cur, row, false))
            .join("")}</ul>`
        : `<p class="empty">${esc(cur.label("planner_no_tasks"))}</p>`) +
        `<a class="linkbtn inline" href="${plannerHref("todo")}">${esc(cur.label("overview_all_tasks"))}</a>`,
    );
    slot.onchange = (e) => {
      const key = e.target.dataset.key;
      planner.save(key, { text: planner.state().items[key].text, done: e.target.checked });
    };
  };
  planner.onChange(draw);
  planner.refresh();
  draw();
}

export async function renderBoard(ctx) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  ctx.renderTeacherBar(null);
  document.title = `${cur.label("nav_overview")} | ${cur.config.site.name}`;
  const message = (html) => (app.innerHTML = `<div class="dash">${html}</div>`);

  if (!store.isTeacher()) {
    message(
      `<p class="empty">${esc(cur.label("overview_login"))}</p>` +
        `<button type="button" class="btn primary" id="tlogin">${esc(cur.label("records_login_button"))}</button>`,
    );
    app.querySelector("#tlogin").onclick = () => {
      document.getElementById("login").showModal();
      document.getElementById("pw").focus();
    };
    return;
  }

  let data;
  try {
    data = await store.loadDashboard();
  } catch (e) {
    message(`<p class="empty">${esc(cur.label("overview_missing"))}</p>`);
    return;
  }
  const route = currentRoute();
  if (route.name !== "teacher" || route.page) return; // the reader moved on while it loaded

  teacherShell(ctx, app, "teacher", "tmain", pageHtml(ctx, data));
  ownerCards(ctx, app, data);
  app.querySelectorAll("[data-set]").forEach((b) => {
    b.onclick = () => {
      store.setReview(b.dataset.id, { status: b.dataset.set });
      ctx.render();
    };
  });
  const all = app.querySelector("#tq-all");
  if (all)
    all.onclick = () => {
      view.all = true;
      ctx.render();
    };
  app.querySelectorAll("[data-topic]").forEach((b) => {
    b.onclick = () => {
      view.topic = b.dataset.topic;
      app.querySelector("#tcov-note").textContent = view.topic;
    };
  });
}
