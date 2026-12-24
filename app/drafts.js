// Unpublished rewording of an article's summary and "why it matters". Drafts stay on this device until they are
// published or discarded, so closing the tab does not lose work. They are shown only in the teacher view.

const KEY = "econlens-drafts";
export const TEXT_FIELDS = ["summary", "why_it_matters"];

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch (e) {
    return {};
  }
}

let drafts = read(); // {article id: {field: {before: [paragraphs], after: [paragraphs]}}}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts));
    return true;
  } catch (e) {
    return false; // kept for this page only
  }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const paragraphsOf = (article, field) => (article[field] || {}).paragraphs || [];

// A blank line starts a new paragraph.
export const toParagraphs = (text) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

export const get = (id, field) => (drafts[id] || {})[field] || null;
export const count = () => Object.values(drafts).reduce((n, d) => n + Object.keys(d).length, 0);
export const all = () =>
  Object.entries(drafts).flatMap(([article, fields]) =>
    Object.entries(fields).map(([field, d]) => ({ article, field, ...d })),
  );

// `before` is the published text the draft was written against; the publish is refused if that has moved on.
export function set(id, field, before, after) {
  if (same(before, after)) return discard(id, field);
  drafts = { ...drafts, [id]: { ...drafts[id], [field]: { before, after } } };
  return save();
}

export function discard(id, field) {
  if (drafts[id]) {
    delete drafts[id][field];
    if (!Object.keys(drafts[id]).length) delete drafts[id];
  }
  return save();
}

export function clear() {
  drafts = {};
  save();
}

// A published draft goes. One that was changed again while publishing stays, now measured from what was published.
export function published(id, field, after) {
  const d = get(id, field);
  if (!d) return;
  if (same(d.after, after)) discard(id, field);
  else set(id, field, after, d.after);
}

// A copy of the article showing its drafts.
export function applyTo(article) {
  const mine = drafts[article.id];
  if (!mine) return article;
  const copy = { ...article };
  Object.entries(mine).forEach(([field, d]) => {
    copy[field] = { ...copy[field], paragraphs: d.after };
  });
  return copy;
}
