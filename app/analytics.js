// Counting how the site is used, as totals only. Everything about the counting service is in this file, so that
// changing service means changing this file alone.
//
// It asks GoatCounter for a one-pixel image and runs none of its code. No cookie is set, and nothing a reader
// types is ever sent. Only the live site counts, never a teacher, and anyone can turn it off (#/privacy).
import { isTeacher } from "./store.js";

const ENDPOINT = "https://econlens.goatcounter.com/count";
const LIVE_HOST = "econlens.uk";
const OFF_KEY = "econlens-no-count";

let lastPage = null;
let referrerSent = false;
const counted = new Set(); // actions already counted while this page has been on screen

export function countingOff() {
  try {
    return localStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
}

export function setCounting(on) {
  try {
    if (on) localStorage.removeItem(OFF_KEY);
    else localStorage.setItem(OFF_KEY, "1");
  } catch {
    /* storage is blocked: there is nowhere to keep the choice */
  }
}

function send(params) {
  if (location.hostname !== LIVE_HOST || navigator.webdriver || isTeacher() || countingOff())
    return;
  const query = new URLSearchParams({
    ...params,
    s: [screen.width, screen.height, window.devicePixelRatio || 1].join(","),
    rnd: Math.random().toString(36).slice(2, 8), // or the browser would reuse the last answer
  });
  new Image().src = `${ENDPOINT}?${query}`;
}

// One page view. Redrawing the same page does not count again.
export function countPage(path) {
  if (path === lastPage) return;
  lastPage = path;
  counted.clear();
  const arrived = !referrerSent; // where the reader came from belongs to the first page only
  referrerSent = true;
  send({
    p: path,
    t: document.title,
    ...(arrived && document.referrer && !document.referrer.includes(`//${LIVE_HOST}/`)
      ? { r: document.referrer }
      : {}),
    ...(arrived && location.search ? { q: location.search } : {}), // labelled links, such as ?ref=tiktok
  });
}

// Something a reader did, such as "section/theory/<article id>". Counted once each time the page is shown.
export function countAction(name) {
  if (counted.has(name)) return;
  counted.add(name);
  send({ p: name, e: "true" });
}
