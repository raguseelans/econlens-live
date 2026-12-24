// Publishing from the teacher view. The changes go to the teacher's Google script, which starts the GitHub job that
// applies and publishes them. The script address and the teacher's code are kept in this browser only.
import * as store from "./store.js";
import * as drafts from "./drafts.js";
import * as suggestions from "./suggestions.js";

const SETTINGS = "econlens-publish"; // localStorage if remembered, otherwise sessionStorage
const PENDING = "econlens-publishing"; // the publish under way, so a reload can pick it up again
const SYNCED = "econlens-synced"; // set once drafts have been synced from this browser
const POLL_MS = 5000;
const POLL_LIMIT = 120; // ten minutes
const ADDRESS = /^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[\w-]+\/exec$/;

const ERRORS = {
  code: "That code was not accepted.",
  busy: "Another publish is running. Wait a minute, then publish.",
  large: "That is too much to publish at once. Publish fewer changes.",
  empty: "There is nothing to publish.",
};

let progress = null; // { text, working, reasons, link, reload }
let changed = () => {};
let polling = false;

export const onChange = (fn) => (changed = fn);
export const current = () => progress;
export const busy = () => !!(progress && progress.working);
export const validAddress = (url) => ADDRESS.test(url);

function show(text, more = {}) {
  progress = { text, ...more };
  changed();
}

function read(storage, key) {
  try {
    return JSON.parse(storage.getItem(key) || "null");
  } catch (e) {
    return null;
  }
}

function write(storage, key, value) {
  try {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* kept for this page only */
  }
}

let memory = null;
export const settings = () =>
  memory || read(sessionStorage, SETTINGS) || read(localStorage, SETTINGS);

export function saveSettings(value, remember) {
  memory = value;
  write(sessionStorage, SETTINGS, value);
  write(localStorage, SETTINGS, remember ? value : null);
}

export function forgetSettings() {
  memory = null;
  write(sessionStorage, SETTINGS, null);
  write(localStorage, SETTINGS, null);
}

// What differs between the teacher's unsaved decisions and drafts and the articles as loaded.
export function changes() {
  if (!store.isTeacher()) return [];
  const entries = new Map(store.state.teacherIndex.articles.map((e) => [e.id, e]));
  const text = drafts
    .all()
    .filter((d) => entries.has(d.article))
    .map(({ article, field, before, after }) => ({ article, field, before, after }));
  const decisions = Object.entries(store.state.review).flatMap(([id, review]) => {
    const entry = entries.get(id);
    if (!entry) return [];
    return ["status", "primary"]
      .filter((field) => review[field] && review[field] !== entry[field])
      .map((field) => ({ article: id, field, before: entry[field], after: review[field] }));
  });
  const answered = suggestions.changes().filter((c) => entries.has(c.article));
  return [...decisions, ...text, ...answered];
}

async function call(body) {
  const { url, code } = settings();
  // A plain-text body keeps this a "simple" request: Apps Script cannot answer a preflight.
  const response = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ ...body, code }),
    signal: AbortSignal.timeout(60000),
  });
  return response.json();
}

// The owner's requests about who may publish. Returns the script's answer, or one saying why there is none.
export async function manage(request) {
  try {
    const reply = await call(request);
    if (reply.ok) return reply;
    if (reply.error === "code") forgetSettings();
    const why = {
      owner: "Only the person who set up publishing can do this.",
      unknown: "Your Google script needs updating before it can do this.",
    };
    return {
      ok: false,
      why:
        why[reply.error] || ERRORS[reply.error] || reply.detail || "The script could not do that.",
    };
  } catch (e) {
    return { ok: false, why: "Could not reach your Google script. Check your connection." };
  }
}

// Exchanges drafts with the copy kept by the Google script. `quiet` leaves the progress message as it is.
export async function sync(quiet) {
  const say = quiet ? () => {} : show;
  if (busy() && !quiet) return false;
  say("Syncing your drafts", { working: true });
  try {
    const reply = await call({ action: "sync", drafts: drafts.state() });
    if (!reply.ok) {
      if (reply.error === "code") forgetSettings();
      say(
        reply.error === "unknown"
          ? "Your Google script needs updating before it can keep drafts."
          : ERRORS[reply.error] || `The script could not do that. ${reply.detail || ""}`,
      );
      return false;
    }
    drafts.merge(reply.drafts);
    write(localStorage, SYNCED, true);
    say("Drafts synced.");
    return true;
  } catch (e) {
    say("Could not reach your Google script. Check the address and your connection.");
    return false;
  }
}

// The salt changes with every export, so a different one means the new site is being served.
async function liveSalt() {
  const response = await fetch("teacher/key.json", { cache: "no-store" });
  return (await response.json()).salt;
}

export async function publish() {
  if (busy()) return;
  const list = changes();
  if (!list.length) return show(ERRORS.empty);
  show("Sending your changes", { working: true });
  try {
    const salt = await liveSalt();
    const reply = await call({ action: "publish", changes: list });
    if (!reply.ok) {
      if (reply.error === "code") forgetSettings();
      return show(ERRORS[reply.error] || `The script could not do that. ${reply.detail || ""}`);
    }
    write(sessionStorage, PENDING, { request: reply.request, changes: list, salt });
    await follow();
  } catch (e) {
    show("Could not reach your Google script. Check the address and your connection.");
  }
}

// Carry on watching a publish that was under way when the page was reloaded.
export function resume() {
  if (!polling && !progress && read(sessionStorage, PENDING) && settings()) follow();
}

const wait = () => new Promise((done) => setTimeout(done, POLL_MS));

async function follow() {
  const pending = read(sessionStorage, PENDING);
  if (!pending || polling) return;
  polling = true;
  const finish = (text, more) => {
    write(sessionStorage, PENDING, null);
    show(text, more);
  };
  try {
    show("Waiting to start", { working: true });
    let saved = false,
      failures = 0;
    for (let i = 0; i < POLL_LIMIT; i++) {
      await wait();
      let reply;
      try {
        if (saved) {
          if ((await liveSalt()) !== pending.salt) {
            return finish("Live. Reload and log in again to carry on.", { reload: true });
          }
          continue;
        }
        reply = await call({ action: "status", request: pending.request });
      } catch (e) {
        if (++failures < 5) continue;
        return show("Lost touch with the publish. Reload to check on it again.", { reload: true });
      }
      failures = 0;
      if (!reply.ok) return finish(ERRORS[reply.error] || "The script could not check progress.");
      if (reply.state === "refused") {
        return finish("Refused, so nothing was changed.", {
          reasons: reply.reasons || [],
          link: reply.link,
        });
      }
      if (reply.state === "unpublished") {
        return finish("Your changes are saved, but the site was not rebuilt. Publish again.", {
          link: reply.link,
        });
      }
      if (reply.state === "done") {
        saved = true;
        store.commitPublished(pending.changes);
        // so that the other devices stop offering what has now been published
        if (read(localStorage, SYNCED)) sync(true);
        show("Published. Waiting for the site to update", { working: true });
      } else if (reply.state === "saving") show("Saving your changes", { working: true });
      else if (reply.state === "publishing") show("Saved. Rebuilding the site", { working: true });
    }
    finish("This is taking longer than usual. Reload in a few minutes to check.", { reload: true });
  } finally {
    polling = false;
  }
}
