// The owner's two planner pages, to-do and the project list. They draw what planner.js holds and hand changes back.
import { esc } from "../util.js";
import { currentRoute, teacherHref } from "../router.js";
import * as planner from "../planner.js";
import { teacherShell } from "./teacher-shell.js";
import { connectScript } from "./teacher.js";

const PAGES = { todo: "nav_todo", projects: "nav_projects" };
const GROUPS = {
  next: "planner_group_next",
  later: "planner_group_later",
  undecided: "planner_group_undecided",
};
const STATES = {
  todo: "planner_state_todo",
  doing: "planner_state_doing",
  done: "planner_state_done",
};

export function taskRow(cur, [key, task], removable) {
  return (
    `<li class="ttask"><label><input type="checkbox" data-key="${esc(key)}"${task.done ? " checked" : ""}>` +
    `<span>${esc(task.text)}</span></label>` +
    (removable
      ? `<button type="button" class="linkbtn inline" data-remove="${esc(key)}">${esc(cur.label("planner_remove"))}</button>`
      : "") +
    "</li>"
  );
}

function todoHtml(cur) {
  const rows = planner.tasks();
  return rows.length
    ? `<ul class="tqueue">${rows.map((row) => taskRow(cur, row, true)).join("")}</ul>`
    : `<p class="empty">${esc(cur.label("planner_no_tasks"))}</p>`;
}

function projectsHtml(cur) {
  const { projects, items } = planner.state();
  if (!projects) return `<p class="empty">${esc(cur.label("planner_no_list"))}</p>`;
  return Object.entries(GROUPS)
    .map(([group, heading]) => {
      const rows = projects
        .filter((p) => p.group === group)
        .map((p) => {
          const key = `project|${p.id}`;
          const chosen = (items[key] || {}).state || "todo";
          const options = Object.entries(STATES)
            .map(
              ([s, label]) =>
                `<option value="${s}"${s === chosen ? " selected" : ""}>${esc(cur.label(label))}</option>`,
            )
            .join("");
          return (
            `<li><div><b>${esc(p.title)}</b></div>` +
            `<select data-key="${esc(key)}" aria-label="${esc(p.title)}">${options}</select></li>`
          );
        });
      return rows.length
        ? `<section class="tcard"><header><h3>${esc(cur.label(heading))}</h3></header><ul class="tqueue">${rows.join("")}</ul></section>`
        : "";
    })
    .join("");
}

function noteHtml(cur) {
  const s = planner.state();
  if (s.problem)
    return (
      `<span class="err">${esc(s.problem)}</span> ` +
      (s.unsaved ? `${esc(cur.label("planner_unsaved"))} ` : "") +
      (s.refused
        ? `<button type="button" class="linkbtn inline" id="tother">${esc(cur.label("planner_other_code"))}</button>`
        : `<button type="button" class="linkbtn inline" id="tretry">${esc(cur.label("planner_retry"))}</button>`)
    );
  if (s.saving) return esc(cur.label(s.unsaved ? "planner_saving" : "planner_loading"));
  return "";
}

export function renderPlanner(ctx, page) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  const name = PAGES[page];
  ctx.renderTeacherBar(null);
  document.title = `${cur.label(name)} | ${cur.config.site.name}`;
  if (!store.isTeacher()) {
    location.replace(teacherHref()); // the overview asks for the login
    return;
  }
  const heading = `<h1>${esc(cur.label(name))}</h1><p class="tnote">${esc(cur.label("planner_private"))}</p>`;

  if (!planner.connected()) {
    teacherShell(
      ctx,
      app,
      page,
      "tmain",
      `${heading}<p>${esc(cur.label("planner_connect_why"))}</p>` +
        `<button type="button" class="btn primary" id="tconnect">${esc(cur.label("planner_connect"))}</button>`,
    );
    app.querySelector("#tconnect").onclick = () => connectScript(ctx);
    return;
  }

  // the form sits outside the part that is redrawn, so typing is never interrupted
  const form =
    page === "todo"
      ? `<form id="tadd" class="tadd"><input name="task" maxlength="500" required autocomplete="off" aria-label="${esc(cur.label("planner_new_task"))}" placeholder="${esc(cur.label("planner_new_task"))}">` +
        `<button class="btn primary" type="submit">${esc(cur.label("planner_add"))}</button></form>`
      : "";
  teacherShell(
    ctx,
    app,
    page,
    "tmain",
    `${heading}${form}<p class="tnote" id="tstate" role="status"></p><div id="tbody"></div>`,
  );
  const body = app.querySelector("#tbody"),
    note = app.querySelector("#tstate");

  const draw = () => {
    if (currentRoute().page !== page || !body.isConnected) return;
    const focused = document.activeElement && document.activeElement.dataset.key;
    note.innerHTML = noteHtml(cur);
    const retry = note.querySelector("#tretry");
    if (retry) retry.onclick = () => planner.refresh();
    const other = note.querySelector("#tother");
    if (other)
      other.onclick = () => {
        planner.forget();
        ctx.render();
      };
    if (!planner.state().loaded) return;
    body.innerHTML = page === "todo" ? todoHtml(cur) : projectsHtml(cur);
    if (focused) body.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus();
  };

  body.onchange = (e) => {
    const key = e.target.dataset.key;
    if (!key) return;
    if (page === "todo")
      planner.save(key, { text: planner.state().items[key].text, done: e.target.checked });
    else planner.save(key, { state: e.target.value });
  };
  body.onclick = (e) => {
    const key = e.target.dataset.remove;
    if (key) planner.save(key, { gone: true });
  };
  const add = app.querySelector("#tadd");
  if (add)
    add.onsubmit = (e) => {
      e.preventDefault();
      const text = add.elements.task.value.trim();
      if (!text) return;
      planner.save(planner.newTaskKey(), { text, done: false });
      add.reset();
    };
  planner.onChange(draw);
  planner.refresh();
  draw();
}
