// Unpublished rewording of parts of an article: summary, "why it matters", the box of labelled points, the chain
// of reasoning, the key terms, the course concepts and the practice questions. Drafts stay on this device until they are published or discarded, so closing the tab does not lose
// work. They are shown only in the teacher view. The shape of each part matches value_of in backend/edits.py.

const KEY = "econlens-drafts";
const GONE = "econlens-drafts-gone"; // when drafts were discarded or published, so that syncing does not revive them
export const FIELDS = [
  "summary",
  "why_it_matters",
  "points",
  "chain",
  "evaluation",
  "figures",
  "key_terms",
  "concepts",
  "questions",
];

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch (e) {
    return {};
  }
}

let drafts = read(KEY); // {article id: {field: {at, before, after}}}
let gone = read(GONE); // {"article id|field": time}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts));
    localStorage.setItem(GONE, JSON.stringify(gone));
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

// Every part of the figures section except the points box, as FIGURES in backend/edits.py.
const FIGURES = ["title", "facts", "chart", "share", "bars", "trend", "more_trends"];
const parts = (visuals, wanted) =>
  Object.fromEntries(Object.entries(visuals || {}).filter(([k]) => FIGURES.includes(k) === wanted));

export function valueOf(article, field) {
  if (field === "figures") return parts(article.visuals, true);
  if (field === "chain") return chainOf(article);
  if (field === "evaluation") return (article.theory || {}).evaluation || [];
  if (field === "key_terms") return article.key_terms || [];
  if (field === "concepts") return (article.theory || {}).concepts || [];
  if (field === "questions") return article.questions || [];
  if (field === "points") {
    const v = article.visuals || {};
    return { title: v.points_title ?? null, items: v.points || [] };
  }
  return (article[field] || {}).paragraphs || [];
}

export function withValue(article, field, value) {
  if (field === "figures")
    return { ...article, visuals: { ...parts(article.visuals, false), ...value } };
  if (field === "chain") return withChain(article, value);
  if (field === "evaluation")
    return { ...article, theory: { ...article.theory, evaluation: value } };
  if (field === "key_terms") return { ...article, key_terms: value };
  if (field === "concepts") return { ...article, theory: { ...article.theory, concepts: value } };
  if (field === "questions") return { ...article, questions: value };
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
  drafts = { ...drafts, [id]: { ...drafts[id], [field]: { at: Date.now(), before, after } } };
  delete gone[`${id}|${field}`];
  return save();
}

function remove(id, field) {
  if (drafts[id]) {
    delete drafts[id][field];
    if (!Object.keys(drafts[id]).length) delete drafts[id];
  }
}

export function discard(id, field) {
  if (get(id, field)) gone[`${id}|${field}`] = Date.now();
  remove(id, field);
  return save();
}

// What is exchanged with the online copy: a draft, or the news that one has gone, under "article id|field".
export function state() {
  const items = {};
  Object.entries(gone).forEach(([key, at]) => (items[key] = { at, gone: true }));
  all().forEach(({ article, field, ...d }) => (items[`${article}|${field}`] = d));
  return items;
}

// Takes in the online copy. For each part the newer of the two wins.
export function merge(items) {
  const mine = state();
  Object.entries(items).forEach(([key, item]) => {
    const [id, field] = key.split("|");
    if (!FIELDS.includes(field) || (mine[key] && mine[key].at >= item.at)) return;
    if (item.gone) {
      gone[key] = item.at;
      remove(id, field);
    } else {
      delete gone[key];
      drafts = { ...drafts, [id]: { ...drafts[id], [field]: item } };
    }
  });
  save();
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
