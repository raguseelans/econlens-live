// Checks on reworded text against the record kept of its source: the figures it stated and a fingerprint of its
// wording (article.source_check, teacher files only). The same rules as backend/checks.py and backend/factsheet.py,
// which check again before anything is saved.
const RUN = 8; // words in a fingerprinted run
const LIMIT = 10; // the most words that may be copied in a row
const QUOTE_LIMIT = 40; // or this many inside quotation marks
const NUMBER = /(?<![\w.])[-\u2212]?\d[\d,]*(?:\.\d+)?/g;
const WORD = /[a-z0-9\u00a3$%']+/g;

// The pieces of writing in one editable part.
export function strings(field, value) {
  if (field === "chain") return value.map((s) => s.text);
  if (field === "points") return value.items.map((p) => p.text);
  if (field === "evaluation") return value.map((p) => p.text);
  if (field === "figures") {
    // figures a teacher could type: official series are downloaded, so they are not read
    const own = [value.trend, ...(value.more_trends || [])].filter((t) => t?.origin === "article");
    return [
      ...(value.facts || []).map((f) => `${f.value} ${f.label}`),
      ...(value.chart ? [value.chart.caption, ...value.chart.values.map(String)] : []),
      ...(value.share ? [value.share.note, ...value.share.parts.map((p) => String(p.value))] : []),
      ...(value.bars ? [value.bars.note, ...value.bars.rows.map((r) => String(r.value))] : []),
      ...own.flatMap((t) => t.series.flatMap((s) => s.points.map((p) => String(p[1])))),
    ];
  }
  if (field === "key_terms") return value.map((t) => t.definition);
  // Wrong options are meant to hold wrong figures, so only the right one is read.
  if (field === "questions")
    return value.flatMap((q) => [
      q.prompt,
      ...(q.options || []).filter((o) => o.key === q.answer_key).map((o) => o.text),
      ...((q.answer_guide || {}).rows || []).flatMap((r) => r.points),
    ]);
  return value;
}

const figures = (text) =>
  (text.match(NUMBER) || [])
    .map((raw) => {
      const plain = raw.replace("\u2212", "-").replace(/,/g, "");
      return { value: Number(plain), decimals: (plain.split(".")[1] || "").length };
    })
    .filter((n) => !(Number.isInteger(n.value) && Math.abs(n.value) <= 10));

const round = (v, decimals) => Math.round(v * 10 ** decimals) / 10 ** decimals;

// Figures that neither the published article nor its source had. Without a record, every figure new to the article.
export function newFigures(published, field, value) {
  const sheet = published.source_check;
  const content = { ...published, source_check: undefined, suggestions: undefined };
  const had = new Set(figures(JSON.stringify(content)).map((n) => n.value));
  const stated = (n) =>
    (sheet ? sheet.figures : []).some(
      (f) =>
        Math.abs(Math.abs(n.value) - Math.abs(f)) <= 1e-9 ||
        round(Math.abs(f), n.decimals) === Math.abs(n.value),
    );
  const added = figures(strings(field, value).join(" ")).filter(
    (n) => !had.has(n.value) && !stated(n),
  );
  return [...new Set(added.map((n) => n.value))];
}

async function fingerprint(words) {
  const bytes = new TextEncoder().encode(words.join(" "));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...hash.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// The start of each run of words copied from the source that is too long.
async function copiedRuns(known, text) {
  const norm = text.toLowerCase().replace(/\u2019/g, "'");
  const words = [...norm.matchAll(WORD)];
  const quotes = [...norm.matchAll(/\u201c[^\u201d]+\u201d|"[^"]+"/g)].map((m) => [
    m.index,
    m.index + m[0].length,
  ]);
  const quoted = (w) => quotes.some(([a, b]) => a <= w.index && w.index < b);
  const hit = await Promise.all(
    words
      .slice(0, Math.max(0, words.length - RUN + 1))
      .map(async (w, i) => known.has(await fingerprint(words.slice(i, i + RUN).map((x) => x[0])))),
  );
  const out = [];
  for (let i = 0; i < hit.length; i++) {
    if (!hit[i]) continue;
    let end = i;
    while (hit[end + 1]) end++;
    const run = words.slice(i, end + RUN);
    if (run.length > LIMIT && !(run.every(quoted) && run.length <= QUOTE_LIMIT))
      out.push(
        run
          .slice(0, LIMIT)
          .map((x) => x[0])
          .join(" "),
      );
    i = end + RUN - 1;
  }
  return out;
}

// Copied wording that the edit adds (what was already published is not held against it).
export async function newCopying(published, field, before, value) {
  const sheet = published.source_check;
  if (!sheet) return [];
  const known = new Set(sheet.fingerprints);
  const find = async (v) =>
    (await Promise.all(strings(field, v).map((t) => copiedRuns(known, t)))).flat();
  const had = await find(before);
  return (await find(value)).filter((run) => !had.includes(run));
}
