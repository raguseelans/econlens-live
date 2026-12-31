// Which words differ between two texts, for showing a suggestion beside what it would replace.

// [kind, text] runs in reading order: "" is in both, "del" only in `before`, "ins" only in `after`.
export function wordDiff(before, after) {
  const x = before.split(/(\s+)/).filter(Boolean),
    y = after.split(/(\s+)/).filter(Boolean);
  const same = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      same[i][j] =
        x[i] === y[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  const out = [];
  const put = (kind, text) => {
    const last = out[out.length - 1];
    if (last && last[0] === kind) last[1] += text;
    else out.push([kind, text]);
  };
  let i = 0,
    j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      put("", x[i]);
      i++;
      j++;
    } else if (j < y.length && (i === x.length || same[i][j + 1] >= same[i + 1][j]))
      put("ins", y[j++]);
    else put("del", x[i++]);
  }
  return out;
}

// One side of the comparison: what both share, plus its own marks, with marks a space apart joined into one.
export const sideOf = (runs, mark) =>
  runs
    .filter(([kind]) => !kind || kind === mark)
    .reduce((out, [kind, text]) => {
      const last = out[out.length - 1],
        earlier = out[out.length - 2];
      if (kind && earlier && earlier[0] === kind && !last[0] && !last[1].trim()) {
        out.pop();
        earlier[1] += last[1] + text;
      } else if (last && last[0] === kind) last[1] += text;
      else out.push([kind, text]);
      return out;
    }, []);

// So little is shared that marking words would mark nearly all of them.
export function isRewrite(runs) {
  let shared = 0,
    all = 0;
  runs.forEach(([kind, text]) => {
    const length = text.replace(/\s/g, "").length;
    all += length;
    if (!kind) shared += 2 * length; // it is on both sides
    if (!kind) all += length;
  });
  return all > 0 && shared / all < 0.45;
}
