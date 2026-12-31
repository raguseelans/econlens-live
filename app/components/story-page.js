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
  const note =
    stage === "failed"
      ? `<p class="err">${esc(cur.label("story_failed"))} ${out(story.link, cur.label("story_see_why"))}</p>`
      : stage === "done"
        ? `<p>${esc(cur.label("story_ready"))}</p><button type="button" class="btn primary" id="sreload">${esc(cur.label("story_reload"))}</button>`
        : `<p class="tnote">${esc(cur.label(story.late ? "story_late" : "story_working"))}</p>`;
  return (
    `<section class="tcard"><p class="story-url">${out(story.url, story.url)}</p>` +
    (stage === "failed" ? "" : `<ol class="tsteps">${steps}</ol>`) +
    note +
    `<p>${out(story.session, cur.label("story_session"))} ` +
    `<button type="button" class="linkbtn inline" id="sclear">${esc(cur.label("story_clear"))}</button></p></section>`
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
      `<p class="tnote" id="sstate" role="status"></p><div id="sbody"></div>`,
  );
  const form = app.querySelector("#sadd"),
    note = app.querySelector("#sstate"),
    body = app.querySelector("#sbody");
  const here = () => currentRoute().page === "stories" && body.isConnected;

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
    body.innerHTML = storyHtml(cur, story);
    const clear = body.querySelector("#sclear");
    if (clear) clear.onclick = () => ask({ action: "storyClear" });
    const reload = body.querySelector("#sreload");
    if (reload) reload.onclick = () => location.reload();
    if (story && story.stage !== "done" && story.stage !== "failed")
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
  ask({ action: "storyStatus" });
}
