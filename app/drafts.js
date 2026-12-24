// Unpublished rewording of parts of an article: summary, "why it matters", the box of labelled points and the chain
// of reasoning. Drafts stay on this device until they are published or discarded, so closing the tab does not lose
// work. They are shown only in the teacher view. The shape of each part matches value_of in backend/edits.py.

const KEY = "econlens-drafts";
export const FIELDS = ["summary", "why_it_matters", "points", "chain"];

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch (e) {
    return {};
  }
}

let drafts = read(); // {article id: {field: {before, after}}}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts));
    return true;
  } catch (e) {
    return false; // kept for this page only
  }
}

// Equal whatever order the keys are in.
const stable = (v) =>
  JSON.stringify(v, (key, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([k], [j]) => k.localeCompare(j)))
      : x,
  );
export const same = (a, b) => stable(a) === stable(b);

// The chain as one object per step, so that a step carries its headline, highlights and diagrams when it moves.
function chainOf(article) {
  const th = article.theory || {};
  return (th.chain || []).map((text, i) => ({
    text,
    title: (th.chain_titles || [])[i] ?? null,
    theory: (th.chain_theory || [])[i] || [],
    diagrams: (th.diagrams || [])
      .filter((d) => d.step === i + 1)
      .map((d) => ({ scenario: d.scenario, caption: d.caption })),
  }));
}

function withChain(article, steps) {
  const th = { ...(article.theory || {}) };
  th.chain = steps.map((s) => s.text);
  if (steps.every((s) => s.title === null)) delete th.chain_titles;
  else th.chain_titles = steps.map((s) => s.title || "");
  if (th.chain_theory || steps.some((s) => s.theory.length))
    th.chain_theory = steps.map((s) => s.theory);
  th.diagrams = steps.flatMap((s, i) => s.diagrams.map((d) => ({ ...d, step: i + 1 })));
  if (!th.diagrams.length) delete th.diagrams;
  return { ...article, theory: th };
}

export function valueOf(article, field) {
  if (field === "chain") return chainOf(article);
  if (field === "points") {
    const v = article.visuals || {};
    return { title: v.points_title ?? null, items: v.points || [] };
  }
  return (article[field] || {}).paragraphs || [];
}

export function withValue(article, field, value) {
  if (field === "chain") return withChain(article, value);
  if (field === "points") {
    const visuals = { ...article.visuals, points: value.items };
    if (value.title === null) delete visuals.points_title;
    else visuals.points_title = value.title;
    return { ...article, visuals };
  }
  return { ...article, [field]: { ...article[field], paragraphs: value } };
}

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
  return Object.entries(drafts[article.id] || {}).reduce(
    (copy, [field, d]) => withValue(copy, field, d.after),
    article,
  );
}
