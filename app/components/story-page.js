// The owner's story page: paste a link, then watch it being written, saved and published. The Google script
// does the work and holds the task's token; this page only asks it how far the story has got.
import { esc } from "../util.js";
import { currentRoute, teacherHref } from "../router.js";
import * as publisher from "../publish.js";
import { teacherShell } from "./teacher-shell.js";
import { connectScript, AGAIN } from "./teacher.js";

const WAIT_MS = 15000;
const STEPS = ["writing", "saving", "publishing", "done"];
const NAMES = {
  writing: "story_step_writing",
  saving: "story_step_saving",
  publishing: "story_step_publishing",
  done: "story_step_done",
};
let timer = null;

// Only web addresses are ever made into links.
const out = (href, text) =>
  /^https:\/\//.test(href)
    ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`
    : "";

export function storyHtml(cur, story) {
  if (!story) return "";
  const stage = story.stage === "waiting" ? "saving" : story.stage,
    at = STEPS.indexOf(stage);
  const steps = STEPS.map((step, i) => {
    const state = stage === "done" || i < at ? "done" : i === at ? "now" : "later";
    return `<li class="${state}"${state === "now" ? ' aria-current="step"' : ""}>${esc(cur.label(NAMES[step]))}</li>`;
  }).join("");
  const stopped = stage === "failed" || stage === "rejected";
  const note =
    stage === "rejected"
      ? `<p>${esc(cur.label("story_rejected"))} ${esc(story.reason || "")}</p>`
      : stage === "failed"
        ? `<p class="err">${esc(cur.label("story_failed"))} ${out(story.link, cur.label("story_see_why"))}</p>`
        : stage === "done"
          ? `<p>${esc(cur.label("story_ready"))}</p><button type="button" class="btn primary" id="sreload">${esc(cur.label("story_reload"))}</button>`
          : `<p class="tnote">${esc(cur.label(story.late ? "story_late" : "story_working"))}</p>`;
  return (
    `<section class="tcard"><p class="story-url">${out(story.url, story.url)}</p>` +
    (stopped ? "" : `<ol class="tsteps">${steps}</ol>`) +
    note +
    `<p>${out(story.session, cur.label("story_session"))} ` +
    `<button type="button" class="linkbtn inline" id="sclear">${esc(cur.label("story_clear"))}</button></p></section>`
  );
}

// The daily task's suggestions. `busy` while a story is being written, as only one runs at a time.
export function suggestHtml(cur, stories, busy) {
  const rows = stories
    .map((s, i) => {
      const count = s.articles
        ? `${cur.label("story_topic_have")} ${Number(s.articles)}`
        : cur.label("story_topic_none");
      return (
        `<li><div><p class="sugg-title">${out(s.url, s.title) || esc(s.title)}</p>` +
        `<p class="tnote">${esc(s.source)} · ${esc(s.published)}</p>` +
        `<p><strong>${esc(s.topic)}</strong> · ${esc(count)}</p><p>${esc(s.why)}</p></div>` +
        `<button type="button" class="btn" data-i="${i}"${busy ? " disabled" : ""}>${esc(cur.label("story_add"))}</button></li>`
      );
    })
    .join("");
  return (
    `<h2>${esc(cur.label("story_suggest_title"))}</h2>` +
    (rows
      ? `<ul class="tsugg-stories">${rows}</ul>`
      : `<p class="tnote">${esc(cur.label("story_suggest_none"))}</p>`)
  );
}

export function renderStories(ctx) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  ctx.renderTeacherBar(null);
  clearTimeout(timer);
  document.title = `${cur.label("nav_stories")} | ${cur.config.site.name}`;
  if (!store.isTeacher()) {
    location.replace(teacherHref()); // the overview asks for the login
    return;
  }
  const heading = `<h1>${esc(cur.label("nav_stories"))}</h1><p class="tnote">${esc(cur.label("planner_private"))}</p>`;

  if (!publisher.settings()) {
    teacherShell(
      ctx,
      app,
      "stories",
      "tmain",
      `${heading}<p>${esc(cur.label("story_connect_why"))}</p>` +
        `<button type="button" class="btn primary" id="tconnect">${esc(cur.label("planner_connect"))}</button>`,
    );
    app.querySelector("#tconnect").onclick = () => connectScript(ctx);
    return;
  }

  teacherShell(
    ctx,
    app,
    "stories",
    "tmain",
    `${heading}<form id="sadd" class="tadd"><input name="url" type="url" maxlength="500" required autocomplete="off" aria-label="${esc(cur.label("story_link"))}" placeholder="${esc(cur.label("story_link"))}">` +
      `<button class="btn primary" type="submit">${esc(cur.label("story_add"))}</button></form>` +
      `<p class="tnote">${esc(cur.label("story_again_hint"))}</p>` +
      `<p class="tnote" id="sstate" role="status"></p><div id="sbody"></div><section id="ssugg"></section>`,
  );
  const form = app.querySelector("#sadd"),
    note = app.querySelector("#sstate"),
    body = app.querySelector("#sbody"),
    sugg = app.querySelector("#ssugg");
  const here = () => currentRoute().page === "stories" && body.isConnected;

  let list = null, // null until it has been fetched
    busy = false;
  const drawList = () => {
    if (!list) return;
    sugg.innerHTML = suggestHtml(cur, list, busy);
    sugg.querySelectorAll("button[data-i]").forEach((button) => {
      button.onclick = async () => {
        button.disabled = true;
        note.textContent = cur.label("story_starting");
        form.scrollIntoView({ block: "nearest" });
        if (!(await ask({ action: "story", url: list[button.dataset.i].url })))
          button.disabled = false;
      };
    });
  };
  const loadList = async () => {
    const reply = await publisher.manage({ action: "suggestions" });
    if (!here()) return;
    if (!reply.ok) {
      sugg.innerHTML = `<p class="err">${esc(reply.why)}</p>`;
      return;
    }
    list = reply.stories;
    drawList();
  };

  const ask = async (request) => {
    clearTimeout(timer);
    const reply = await publisher.manage(request);
    if (!here()) return false;
    if (!reply.ok) {
      note.innerHTML = `<span class="err">${esc(reply.why)}</span>`;
      // a lost connection should not end the watching
      if (!reply.error && request.action === "storyStatus")
        timer = setTimeout(() => ask(request), WAIT_MS);
      return false;
    }
    note.textContent = "";
    const story = reply.story;
    busy = !!story && !["done", "failed", "rejected"].includes(story.stage);
    if (story && list && ["done", "rejected"].includes(story.stage))
      list = list.filter((s) => s.url !== story.url);
    drawList();
    body.innerHTML = storyHtml(cur, story);
    const clear = body.querySelector("#sclear");
    if (clear) clear.onclick = () => ask({ action: "storyClear" });
    const reload = body.querySelector("#sreload");
    if (reload) reload.onclick = () => location.reload();
    if (story && !["done", "failed", "rejected"].includes(story.stage))
      timer = setTimeout(() => here() && ask({ action: "storyStatus" }), WAIT_MS);
    return true;
  };

  form.elements.url.value = sessionStorage.getItem(AGAIN) || "";
  sessionStorage.removeItem(AGAIN);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    note.textContent = cur.label("story_starting");
    if (await ask({ action: "story", url: form.elements.url.value.trim() })) form.reset();
    button.disabled = false;
  };
  ask({ action: "storyStatus" }).then(loadList);
}
