// The maths behind every diagram: lines and curves in a 0-100 by 0-100 box, where they meet, and how they move.
// Nothing here is drawn. Each picture is computed from these, so equilibria, intercepts and shaded areas are exact
// by construction and the tests can check them.

// A straight line is y = c + m*x (m = 0 is a horizontal line). A vertical line is {x: k}.
// A curve is a polyline {pts: [{x, y}, ...]} sampled finely enough to look smooth.
export const line = (c, m) => ({ c, m });
export const vertical = (x) => ({ x });
export const polyline = (pts) => ({ pts });
// Sample y = f(x) for x from a to b into a curve.
export const sample = (f, a, b, step = 1) => {
  const pts = [];
  for (let x = a; x < b + 1e-9; x += step) pts.push({ x, y: f(x) });
  return polyline(pts);
};

export const isVertical = (l) => l.x !== undefined;
export const isPoly = (l) => l.pts !== undefined;
export const yAt = (l, x) => {
  if (isPoly(l)) {
    for (let i = 0; i < l.pts.length - 1; i++) {
      const a = l.pts[i],
        b = l.pts[i + 1];
      if (a.x !== b.x && x >= Math.min(a.x, b.x) - 1e-12 && x <= Math.max(a.x, b.x) + 1e-12)
        return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
    }
    return NaN;
  }
  return l.c + l.m * x;
};
export const xAt = (l, y) => (isVertical(l) ? l.x : (y - l.c) / l.m);

// Move a curve right by dx (positive) and up by dy.
export function shift(l, dx = 0, dy = 0) {
  if (isPoly(l)) return polyline(l.pts.map((p) => ({ x: p.x + dx, y: p.y + dy })));
  if (isVertical(l)) return vertical(l.x + dx);
  return line(l.c + dy - l.m * dx, l.m);
}

// Every curve as a list of segments, so any two curves can be crossed the same way.
function segs(l) {
  if (isPoly(l)) return l.pts.slice(0, -1).map((p, i) => [p, l.pts[i + 1]]);
  if (isVertical(l))
    return [
      [
        { x: l.x, y: -50 },
        { x: l.x, y: 150 },
      ],
    ];
  return [
    [
      { x: -50, y: yAt(l, -50) },
      { x: 150, y: yAt(l, 150) },
    ],
  ];
}

// Where two curves cross (the first crossing, left to right), or null if they never do.
export function meet(a, b) {
  if (!isPoly(a) && !isPoly(b)) {
    if (isVertical(a) && isVertical(b)) return null;
    if (isVertical(a)) return { x: a.x, y: yAt(b, a.x) };
    if (isVertical(b)) return { x: b.x, y: yAt(a, b.x) };
    if (a.m === b.m) return null;
    const x = (b.c - a.c) / (a.m - b.m);
    return { x, y: yAt(a, x) };
  }
  let best = null;
  for (const [p1, p2] of segs(a))
    for (const [q1, q2] of segs(b)) {
      const d = (p2.x - p1.x) * (q2.y - q1.y) - (p2.y - p1.y) * (q2.x - q1.x);
      if (Math.abs(d) < 1e-12) continue;
      const t = ((q1.x - p1.x) * (q2.y - q1.y) - (q1.y - p1.y) * (q2.x - q1.x)) / d;
      const u = ((q1.x - p1.x) * (p2.y - p1.y) - (q1.y - p1.y) * (p2.x - p1.x)) / d;
      if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) continue;
      const pt = { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
      if (!best || pt.x < best.x) best = pt;
    }
  return best;
}

// How far a point is from a curve (0 when it is on it): for the tests.
export function distance(l, p) {
  let best = Infinity;
  for (const [a, b] of segs(l)) {
    const vx = b.x - a.x,
      vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy)));
    best = Math.min(best, Math.hypot(a.x + t * vx - p.x, a.y + t * vy - p.y));
  }
  return best;
}

// The part of a curve inside the drawing (x between 2 and 90, y between 8 and 98, so nothing ends on an axis),
// as a list of points, left to right.
export function clip(l, xlo = 2, xhi = 90, ylo = 8, yhi = 98) {
  if (isPoly(l)) return l.pts.filter((p) => p.x >= xlo && p.x <= xhi && p.y >= ylo && p.y <= yhi);
  if (isVertical(l))
    return [
      { x: l.x, y: ylo },
      { x: l.x, y: yhi },
    ];
  if (l.m === 0)
    return [
      { x: xlo, y: l.c },
      { x: 100, y: l.c },
    ]; // a horizontal line runs on a little past the curves, so its name clears theirs
  const xa = (ylo - l.c) / l.m,
    xb = (yhi - l.c) / l.m;
  const [xmin, xmax] = xa < xb ? [xa, xb] : [xb, xa];
  const x1 = Math.max(xlo, xmin),
    x2 = Math.min(xhi, xmax);
  return [
    { x: x1, y: yAt(l, x1) },
    { x: x2, y: yAt(l, x2) },
  ];
}

export const area = (poly) => {
  let a = 0;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  });
  return Math.abs(a) / 2;
};
