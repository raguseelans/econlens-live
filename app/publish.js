// Publishing from the teacher view. The changes go to the teacher's Google script, which starts the GitHub job that
// applies and publishes them. The teacher's code is kept only until logout or the tab closes, never on disk, so that
// nobody who uses the same computer later picks it up.
import * as store from "./store.js";
import * as drafts from "./drafts.js";
import * as suggestions from "./suggestions.js";

const SETTINGS = "econlens-publish"; // sessionStorage: the address, the code and the token
const DEVICE = "econlens-device"; // localStorage: the address and token alone, which open nothing without the code
const PENDING = "econlens-publishing"; // the publish under way, so a reload can pick it up again
const SYNCED = "econlens-synced"; // set once drafts have been synced from this browser
const POLL_MS = 5000;
const POLL_LIMIT = 120; // ten minutes
// GitHub and the Google script refuse much more than this at once, so more is sent in parts.
const BATCH_CHARS = 55000;
const BUSY_TRIES = 36; // three minutes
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
export const settings = () => memory || read(sessionStorage, SETTINGS);
export const device = () => read(localStorage, DEVICE);

export function saveSettings(value) {
  memory = value;
  write(sessionStorage, SETTINGS, value);
  const { url, token = device()?.token } = value;
  write(localStorage, DEVICE, { url, token });
}

export function forgetSettings() {
  memory = null;
  write(sessionStorage, SETTINGS, null);
}

// Earlier versions could keep the code on disk. Remove any left behind.
if (typeof window !== "undefined") write(window.localStorage, SETTINGS, null);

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

const size = (list) => JSON.stringify({ changes: list }).length;
const byArticle = (list) =>
  Object.values(
    list.reduce((all, c) => ((all[c.article] = [...(all[c.article] || []), c]), all), {}),
  );

// Parts small enough to send. An article's changes stay together, because they are checked together: a highlight
// may point at a key term added in the same publish.
export function batches(list, limit = BATCH_CHARS) {
  return byArticle(list).reduce((out, group) => {
    const last = out[out.length - 1];
    if (last && size([...last, ...group]) <= limit) last.push(...group);
    else out.push([...group]);
    return out;
  }, []);
}

export async function ask(url, body) {
  // A plain-text body keeps this a "simple" request: Apps Script cannot answer a preflight.
  const response = await fetch(url, {
    method: "POST",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  return response.json();
}

function call(body) {
  const { url, code, token } = settings();
  return ask(url, { ...body, code, token });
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
      error: reply.error,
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
  const response = await fetch("/teacher/key.json", { cache: "no-store" });
  return (await response.json()).salt;
}

const wait = () => new Promise((done) => setTimeout(done, POLL_MS));

// Sends the next part. Returns why it could not, or nothing once it is under way.
async function send(pending) {
  const [list, ...rest] = pending.queue;
  const salt = await liveSalt();
  let reply;
  for (let i = 0; i < BUSY_TRIES; i++) {
    reply = await call({ action: "publish", changes: list });
    // Only worth waiting when earlier parts have gone, and they are what is still running.
    if (reply.ok || reply.error !== "busy" || !pending.sent) break;
    await wait();
  }
  if (!reply.ok) {
    if (reply.error === "code") forgetSettings();
    return ERRORS[reply.error] || `The script could not do that. ${reply.detail || ""}`;
  }
  const next = { ...pending, queue: rest, changes: list, request: reply.request, salt };
  write(sessionStorage, PENDING, { ...next, sent: pending.sent + 1 });
}

export async function publish() {
  if (busy()) return;
  const list = changes();
  if (!list.length) return show(ERRORS.empty);
  show("Sending your changes", { working: true });
  try {
    const why = await send({ queue: batches(list), sent: 0, saved: 0, reasons: [] });
    if (why) return show(why);
    await follow();
  } catch (e) {
    show("Could not reach your Google script. Check the address and your connection.");
  }
}

// Carry on watching a publish that was under way when the page was reloaded.
export function resume() {
  if (!polling && !progress && read(sessionStorage, PENDING) && settings()) follow();
}

async function follow() {
  let pending = read(sessionStorage, PENDING);
  if (!pending || polling) return;
  // a publish begun before parts existed
  pending = { queue: [], sent: 1, saved: 0, reasons: [], ...pending };
  polling = true;
  const finish = (text, more) => {
    write(sessionStorage, PENDING, null);
    show(text, more);
  };
  const part = () =>
    pending.queue.length || pending.sent > 1
      ? ` (part ${pending.sent}, ${pending.queue.length} to go)`
      : "";
  // Starts the next part. False when there is none to start, or it could not be started.
  const advance = async () => {
    let why;
    try {
      why = await send(pending);
    } catch (e) {
      why = "Could not reach your Google script.";
    }
    if (why) {
      const left = pending.queue.flat().length;
      finish(`${why} ${left} changes were not sent. Publish again to send them.`, {
        reasons: pending.reasons,
      });
      return false;
    }
    pending = read(sessionStorage, PENDING);
    return true;
  };
  try {
    show(`Waiting to start${part()}`, { working: true });
    let failures = 0,
      polls = 0,
      deploying = false;
    while (polls++ < POLL_LIMIT) {
      await wait();
      let reply;
      try {
        if (deploying) {
          if ((await liveSalt()) !== pending.salt) {
            return finish("Live. Reload and log in again to carry on.", { reload: true });
          }
          continue;
        }
        reply = await call({ action: "status", request: pending.request });
        failures = 0;
        if (!reply.ok) return finish(ERRORS[reply.error] || "The script could not check progress.");
        if (reply.state === "refused") {
          const together = byArticle(pending.changes);
          // One article's problem should not hold back the others: send each on its own.
          if (together.length > 1) pending.queue = [...together, ...pending.queue];
          else {
            const why = reply.reasons || [];
            pending.reasons = [...pending.reasons, ...(why.length ? why : ["No reason given."])];
            pending.link = reply.link;
          }
        } else if (reply.state === "unpublished") {
          return finish("Your changes are saved, but the site was not rebuilt. Publish again.", {
            link: reply.link,
          });
        } else if (reply.state === "done") {
          pending.saved += pending.changes.length;
          store.commitPublished(pending.changes);
          // so that the other devices stop offering what has now been published
          if (read(localStorage, SYNCED)) sync(true);
        } else {
          if (reply.state === "saving") show(`Saving your changes${part()}`, { working: true });
          else if (reply.state === "publishing")
            show(`Saved. Rebuilding the site${part()}`, { working: true });
          continue;
        }
        if (pending.queue.length) {
          if (!(await advance())) return;
          polls = 0;
          show(`Waiting to start${part()}`, { working: true });
        } else if (pending.reasons.length) {
          const text = pending.saved
            ? `Published ${pending.saved} changes. The rest were refused and are still waiting here.`
            : "Refused, so nothing was changed.";
          return finish(text, { reasons: pending.reasons, link: pending.link });
        } else {
          deploying = true;
          show("Published. Waiting for the site to update", { working: true });
        }
      } catch (e) {
        if (++failures < 5) continue;
        return show("Lost touch with the publish. Reload to check on it again.", { reload: true });
      }
    }
    finish("This is taking longer than usual. Reload in a few minutes to check.", { reload: true });
  } finally {
    polling = false;
  }
}
