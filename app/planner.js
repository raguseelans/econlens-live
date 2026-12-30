// The owner's planner as the pages see it: to-dos, project statuses and the project list. It is kept by the
// Google script; here it lives in memory only. A change shows at once and is sent in the background.
import * as publisher from "./publish.js";

let items = {}; // everything the script holds
let unsent = {}; // changes it has not yet confirmed
let list = null; // the projects, or null if the script cannot read them
let loaded = false;
let problem = "";
let refused = false; // the script says this teacher is not the owner
let sending = null;
let code = null; // whose planner this is
let changed = () => {};

export const onChange = (fn) => (changed = fn);

// The owner's menu items (marked data-owner) are listed until there is reason to think this is someone else: the
// script has said so, or has been asked and not yet answered. A device with no script connected lists them, and
// opening one asks to connect. The script itself refuses anyone but the owner.
const showOwnerItems = () =>
  document.body.classList.toggle("not-owner", refused || (connected() && !loaded && !problem));

// Asks the script once who this is, so that the menu can show what belongs to them.
export function recognise() {
  if (connected() && !loaded && !problem) refresh();
  else showOwnerItems();
}
export const connected = () => !!publisher.settings();

export function reset() {
  items = {};
  unsent = {};
  list = null;
  loaded = false;
  problem = "";
  refused = false;
  code = null;
  showOwnerItems();
}

// Drops the saved address and code, so that this device can be connected again with others.
export function forget() {
  publisher.forgetSettings();
  reset();
}

export const state = () => ({
  items: { ...items, ...unsent },
  projects: list,
  loaded,
  problem,
  refused,
  saving: !!sending,
  unsaved: Object.keys(unsent).length,
});

// Sends whatever is waiting and takes the script's copy back. One request at a time.
export function refresh() {
  if (!connected()) return Promise.resolve();
  if (code !== publisher.settings().code) {
    reset();
    code = publisher.settings().code;
  }
  if (sending) return sending;
  const batch = { ...unsent },
    asked = code;
  sending = publisher.manage({ action: "planner", items: batch }).then((reply) => {
    sending = null;
    if (asked !== code) return; // logged out or changed code while waiting
    if (reply.ok) {
      items = reply.items;
      list = reply.projects;
      loaded = true;
      problem = "";
      Object.keys(batch).forEach((key) => {
        if (unsent[key] === batch[key]) delete unsent[key];
      });
    } else {
      problem = reply.why;
      refused = reply.error === "owner";
    }
    showOwnerItems();
    changed();
    if (reply.ok && Object.keys(unsent).length) refresh(); // changed again while this was on its way
  });
  changed();
  return sending;
}

export function save(key, fields) {
  unsent[key] = { ...fields, at: Date.now() };
  refresh();
}

export const newTaskKey = () =>
  "task|" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// The to-dos, those still to do first, each in the order they were written.
export function tasks() {
  return Object.entries(state().items)
    .filter(([key, item]) => key.startsWith("task|") && !item.gone)
    .sort(([a, x], [b, y]) => x.done - y.done || a.localeCompare(b));
}

window.addEventListener("beforeunload", (e) => {
  if (Object.keys(unsent).length) e.preventDefault();
});
