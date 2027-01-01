// Loads the published files and holds the app's state. It knows where files are and how they are
// encrypted. It knows nothing about the economics inside them.
import { deriveKey, decryptJson } from "./crypto.js";
import * as drafts from "./drafts.js";
import { setCounting } from "./analytics.js";
import * as suggestions from "./suggestions.js";

export const SUPPORTED_CONTRACT = ["0.1", "0.2", "0.3", "0.4", "0.5"]; // major.minor versions this app can display
const REVIEW_KEY = "econlens-review";

export const state = {
  config: null,
  index: null, // public index
  tags: {}, // the tags that have a page, with the approved articles that use each
  teacherKey: null, // set after login
  teacherIndex: null, // every article, including pending and flagged
  review: readReview(), // teacher changes not yet applied to the database
  filters: { q: "", theme: "", source: "", status: "", topic: "" },
};
const articleCache = new Map();
let records = null; // the teacher-only article records, loaded when first opened
let dashboard = null; // the teacher overview's facts, loaded when first opened

async function getJson(path) {
  const r = await fetch(`/${path}`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

export async function init() {
  const [config, index, tags] = await Promise.all([
    getJson("config/curriculum.json"),
    getJson("content/index.json"),
    getJson("content/tags.json"),
  ]);
  const major = String(index.contract_version).split(".").slice(0, 2).join(".");
  if (!SUPPORTED_CONTRACT.includes(major)) {
    throw new Error(
      `These files use data contract ${index.contract_version}, which this version of the site cannot display.`,
    );
  }
  state.config = config;
  state.index = index;
  state.tags = tags.tags;
}

export const isTeacher = () => !!state.teacherKey;

// ---------------------------------------------------------------- teacher session
// Students get the tags of published articles; a teacher gets those of every article.
export const tags = () => (isTeacher() ? state.teacherIndex.tags : state.tags) || {};

// Throws unless this is the department password of the published site.
export async function checkPassword(password) {
  await deriveKey(password, await getJson("teacher/key.json"));
}

export async function teacherLogin(password) {
  const info = await getJson("teacher/key.json");
  const key = await deriveKey(password, info);
  const index = await decryptJson(key, await getJson("teacher/index.enc"));
  state.teacherKey = key;
  // Teachers are not counted, so this device stops being counted after they log out too (see analytics.js).
  setCounting(false);
  state.teacherIndex = index;
  articleCache.clear();
  records = null;
  dashboard = null;
}

export function teacherLogout() {
  state.teacherKey = null;
  state.teacherIndex = null;
  state.filters = { ...state.filters, status: "" };
  articleCache.clear();
  records = null;
  dashboard = null;
}

export async function loadRecords() {
  if (!records) records = await decryptJson(state.teacherKey, await getJson("teacher/records.enc"));
  return records;
}

export async function loadDashboard() {
  if (!dashboard)
    dashboard = await decryptJson(state.teacherKey, await getJson("teacher/dashboard.enc"));
  return dashboard;
}

// ---------------------------------------------------------------- reading
let theory = null; // the approved theory pages, loaded when one is first opened

export async function loadTheory(id) {
  if (!theory) theory = await getJson("content/theory.json");
  return Object.hasOwn(theory.pages, id) ? theory.pages[id] : null;
}

// Discarded (archived) articles are left out unless asked for.
export function entries({ archived = false } = {}) {
  const list = isTeacher() ? state.teacherIndex.articles : state.index.articles;
  if (!isTeacher()) return list; // unpublished review changes are for the teacher's own view only
  return list
    .map((e) => {
      const r = state.review[e.id];
      return r ? { ...e, status: r.status || e.status, primary: r.primary || e.primary } : e;
    })
    .filter((e) => archived || e.status !== "archived");
}

export async function loadArticle(id) {
  const entry = (isTeacher() ? state.teacherIndex : state.index).articles.find((e) => e.id === id);
  if (!entry) throw new Error("not found");
  if (!articleCache.has(id)) {
    const blob = await getJson(entry.file);
    articleCache.set(id, isTeacher() ? await decryptJson(state.teacherKey, blob) : blob);
  }
  return isTeacher() ? drafts.applyTo(applyReview(articleCache.get(id))) : articleCache.get(id);
}

// How each sort of question is built (command words, skills and marks), sent only in the encrypted teacher index.
export const questionRules = () => state.teacherIndex.question_rules || {};

// The official series a chart can be drawn from, also sent only in the encrypted teacher index.
export const officialSeries = () => state.teacherIndex.official_series || [];

// Every key term used anywhere, for the teacher to search: {lower-case term: {term, definition}}.
export async function termBank() {
  const bank = new Map();
  if (!isTeacher()) return bank;
  const loaded = await Promise.allSettled(
    state.teacherIndex.articles.map((e) => loadArticle(e.id)),
  );
  loaded.forEach((r) => {
    ((r.value && r.value.key_terms) || []).forEach((t) => {
      if (!bank.has(t.term.toLowerCase())) bank.set(t.term.toLowerCase(), t);
    });
  });
  return bank;
}

// The article as it was published, without the teacher's unsaved changes (only once it has been loaded).
export const publishedArticle = (id) => articleCache.get(id);

// ---------------------------------------------------------------- teacher review overlay
// sessionStorage, not localStorage: pending article ids are teacher-only, so they should not
// outlive the browser tab on a shared machine.
function readReview() {
  try {
    return JSON.parse(sessionStorage.getItem(REVIEW_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

export function setFilter(key, value) {
  state.filters = { ...state.filters, [key]: value };
}

export function setReview(id, patch) {
  state.review = { ...state.review, [id]: { ...state.review[id], ...patch } };
  saveReview();
}

export function clearReview() {
  state.review = {};
  try {
    sessionStorage.setItem(REVIEW_KEY, "{}");
  } catch (e) {
    /* ignore */
  }
}

// Changes that have been saved to the database: show them as they now are and stop listing them as unsaved.
export function commitPublished(changes) {
  if (!isTeacher()) return;
  changes.forEach(({ article, field, before, after }) => {
    const review = { [field]: after };
    const cached = articleCache.get(article);
    const entry = state.teacherIndex.articles.find((e) => e.id === article);
    if (field === "suggestion") {
      suggestionGone(article, before.field);
      return;
    }
    if (drafts.FIELDS.includes(field)) {
      if (cached) articleCache.set(article, drafts.withValue(cached, field, after));
      if (entry && field === "summary") entry.summary = after[0];
      drafts.published(article, field, after);
      const taken = cached && (cached.suggestions || []).find((x) => x.field === field);
      if (taken && drafts.same(taken.after, after)) suggestionGone(article, field);
      return;
    }
    if (cached) articleCache.set(article, applyReview(cached, review));
    if (entry) entry[field] = after;
    const unsaved = state.review[article];
    if (unsaved && unsaved[field] === after) delete unsaved[field];
    if (unsaved && !Object.keys(unsaved).length) delete state.review[article];
  });
  saveReview();
}

// This suggestion has been removed from what is stored.
function suggestionGone(article, field) {
  suggestions.forget(article, field);
  const cached = articleCache.get(article);
  const held = ((cached && cached.suggestions) || []).filter((x) => x.field !== field);
  if (cached) articleCache.set(article, { ...cached, suggestions: held });
  const entry = state.teacherIndex.articles.find((e) => e.id === article);
  if (entry && entry.suggestions) entry.suggestions -= 1;
}

function saveReview() {
  try {
    sessionStorage.setItem(REVIEW_KEY, JSON.stringify(state.review));
  } catch (e) {
    /* kept in memory only */
  }
}

export const reviewCount = () => Object.keys(state.review).length;

export function applyReview(article, r = state.review[article.id]) {
  if (!r) return article;
  const copy = JSON.parse(JSON.stringify(article));
  if (r.status) copy.state = { ...(copy.state || {}), status: r.status };
  if (r.primary && copy.mapping && copy.mapping.primary !== r.primary) {
    // The new main code swaps places with the old one, as the review tool does when the change is applied.
    const old = copy.mapping.primary;
    copy.mapping.secondary = (copy.mapping.secondary || []).map((c) => (c === r.primary ? old : c));
    copy.mapping.primary = r.primary;
  }
  return copy;
}

export function reviewFileText() {
  return JSON.stringify(state.review, null, 2);
}
