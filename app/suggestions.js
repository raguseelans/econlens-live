// Claude's proposed changes (article.suggestions, teacher files only). Using or rejecting one is remembered here until
// it is published. Using one only starts a draft, so the teacher can still reword it first.
import * as drafts from "./drafts.js";

const KEY = "econlens-suggestions"; // {"article id|field": {how: "used" | "rejected", after}}

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch (e) {
    return {};
  }
}

let marks = read();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(marks));
  } catch (e) {
    /* kept for this page only */
  }
}

// The suggestions of an article that have not been answered here.
export const waiting = (article) =>
  (article.suggestions || []).filter((s) => {
    const mark = marks[`${article.id}|${s.field}`];
    if (!mark || !drafts.same(mark.after, s.after)) return true;
    return mark.how === "used" && !drafts.get(article.id, s.field); // the draft was discarded
  });

// How many of an index entry's suggestions are still unanswered, without having to load the article.
export const openCount = (entry) =>
  Math.max(
    0,
    (entry.suggestions || 0) -
      Object.entries(marks).filter(([key, m]) => {
        const [id, field] = key.split("|");
        return id === entry.id && (m.how === "rejected" || drafts.get(id, field));
      }).length,
  );

export function use(id, published, s) {
  drafts.set(id, s.field, drafts.valueOf(published, s.field), s.after);
  marks[`${id}|${s.field}`] = { how: "used", after: s.after };
  save();
}

export function reject(id, s) {
  marks[`${id}|${s.field}`] = { how: "rejected", after: s.after };
  save();
}

// The removals to publish. A used suggestion goes only while its draft is still going to be published, and needs no
// removal of its own if it is published unchanged: applying it drops it. That keeps each publish small.
export const changes = () =>
  Object.entries(marks).flatMap(([key, m]) => {
    const [article, field] = key.split("|");
    if (m.how === "used") {
      const draft = drafts.get(article, field);
      if (!draft || drafts.same(draft.after, m.after)) return [];
    }
    return [{ article, field: "suggestion", before: { field, after: m.after }, after: null }];
  });

export function forget(id, field) {
  delete marks[`${id}|${field}`];
  save();
}

export function clear() {
  marks = {};
  save();
}
