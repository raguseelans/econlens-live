// Diagrams about development and the public finances: the Lorenz diagram and the Gini coefficient, the Laffer curve, the
// Kuznets curve and the Lewis model. Single-shape curves and one two-sector market, all computed.
import { at, done, labour, sym, T } from "./common.js";
import { line, meet, polyline, sample, shift } from "./geometry.js";

// ---------------------------------------------------------------- inequality: the Lorenz diagram and the Gini coefficient
function lorenz(L) {
  const k = 2.2;
  const lor = (x) => 100 * Math.pow(x / 100, k);
  const pts = [];
  for (let x = 0; x <= 100; x += 0.25) pts.push(at(x, lor(x)));
  const aPoly = [at(0, 0), at(100, 100)];
  for (let x = 100; x >= 0; x -= 0.25) aPoly.push(at(x, lor(x)));
  const bPoly = [...pts, at(100, 0)];
  const areaA = 5000 - 10000 / (k + 1),
    areaB = 10000 / (k + 1);
  const nm = {};
  return done(
    L,
    "dg_kind_lorenz",
    {
      x: L("dg_axis_cum_pop"),
      y: L("dg_axis_cum_income"),
      curves: [
        { id: "E", line: polyline([at(0, 0), at(100, 100)]), full: true, stage: 0 },
        { id: "L", line: polyline(pts), full: true, tone: "new", stage: 1 },
      ],
      areas: [
        { poly: aPoly, tone: "a", stage: 2, expect: areaA, tol: 0.5 },
        { poly: bPoly, tone: "b", stage: 2, expect: areaB, tol: 0.5 },
      ],
      notes: [
        { at: at(3, 64), anchor: "start", sym: T(L("dg_line_equality")), stage: 0 },
        { at: at(72, 24), sym: T(L("dg_lorenz_curve")), stage: 1 },
        { at: at(60, 78), sym: T("A"), stage: 2 },
        { at: at(75, 38), sym: T("B"), stage: 2 },
      ],
      legend: [
        { tone: "a", text: L("dg_legend_gini_a"), stage: 2 },
        { tone: "b", text: L("dg_legend_gini_b"), stage: 2 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "the curve starts at the origin and ends at (100, 100)",
          a: lor(0) + (100 - lor(100)),
          b: 0,
        },
        {
          what: "the curve is below the line of equality everywhere",
          a: pts.every((p) => p.y <= p.x + 1e-9) ? 1 : 0,
          b: 1,
        },
        {
          what: "the Gini coefficient A / (A + B) is between 0 and 1",
          a: areaA / (areaA + areaB) > 0 && areaA / (areaA + areaB) < 1 ? 1 : 0,
          b: 1,
        },
        {
          what: "A and B together are the triangle under the line of equality",
          a: areaA + areaB,
          b: 5000,
          tol: 1e-6,
        },
      ],
      captions: [L("dg_lorenz_0", nm), L("dg_lorenz_1", nm), L("dg_lorenz_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the Laffer curve
function laffer(L) {
  const c = 0.0048;
  const f = (x) => c * Math.pow(x, 1.5) * (100 - x);
  const pts = [];
  for (let x = 0; x <= 100; x += 1) pts.push(at(x, f(x)));
  const peak = 60; // d/dx of x^1.5 (100 - x) is zero at x = 60
  const high = 85;
  const nm = { T1: "T1", T2: "T2", R1: "R1", R2: "R2" };
  return done(
    L,
    "dg_kind_laffer",
    {
      x: L("dg_axis_tax_rate"),
      y: L("dg_axis_tax_revenue"),
      curves: [{ id: "F", line: polyline(pts), full: true, stage: 0 }],
      dots: [
        { at: at(high, f(high)), on: ["F"], stage: 1 },
        { at: at(peak, f(peak)), on: ["F"], stage: 2 },
      ],
      guides: [
        { at: at(high, f(high)), toX: sym("T", 1), toY: sym("R", 1), stage: 1 },
        { at: at(peak, f(peak)), toX: sym("T", 2), toY: sym("R", 2), stage: 2 },
      ],
      arrows: [{ from: at(high - 2, f(high) + 4), to: at(peak + 3, f(peak) - 2), stage: 2 }],
      facts: { p1: high, p2: peak, q1: f(high), q2: f(peak) },
      claims: { price: "down", quantity: "up" },
      checks: [
        {
          what: "tax revenue is zero at a zero tax rate and at a 100% rate",
          a: f(0) + f(100),
          b: 0,
        },
        {
          what: "revenue is greatest at the peak",
          a: pts.every((p) => p.y <= f(peak) + 1e-9) ? 1 : 0,
          b: 1,
        },
        {
          what: "cutting the rate from the high point to the peak raises revenue",
          a: f(peak) > f(high) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_laffer_0", nm), L("dg_laffer_1", nm), L("dg_laffer_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the Kuznets curve
function kuznets(L) {
  const f = (x) => 30 + 60 * Math.exp(-Math.pow((x - 45) / 28, 2));
  const curve = sample(f, 2, 98, 1);
  const nm = { Y1: "Y1" };
  return done(
    L,
    "dg_kind_kuznets",
    {
      x: L("dg_axis_income_head"),
      y: L("dg_axis_inequality"),
      curves: [{ id: "K", line: curve, stage: 0 }],
      dots: [{ at: at(45, f(45)), on: ["K"], stage: 1 }],
      guides: [{ at: at(45, f(45)), toX: sym("Y", 1), toY: sym("I", "max"), stage: 1 }],
      facts: {},
      claims: {},
      checks: [
        {
          what: "inequality rises and then falls as income per head grows (an inverted U)",
          a: f(45) > f(10) && f(45) > f(90) ? 1 : 0,
          b: 1,
        },
        {
          what: "the highest point of the curve is at the turning point",
          a: Math.max(...curve.pts.map((p) => p.y)) <= f(45) + 1e-9 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_kuznets_0", nm), L("dg_kuznets_1", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the Lewis model: surplus labour from the traditional sector
function lewis(L) {
  const w0 = 22,
    lt = 52,
    slope = 1.5;
  const S = polyline([at(2, w0), at(lt, w0), at(90, w0 + slope * (90 - lt))]);
  const D1 = line(52, -1),
    D2 = shift(D1, 12),
    D3 = shift(D1, 44);
  const e1 = meet(D1, S),
    e2 = meet(D2, S),
    e3 = meet(D3, S);
  const nm = {
    L1: "L1",
    L2: "L2",
    L3: "L3",
    Lt: "Lt",
    W1: "W1",
    W3: "W3",
    S: "S",
    D1: "D1",
    D2: "D2",
    D3: "D3",
  };
  return done(
    L,
    "dg_kind_lewis",
    {
      ...labour(L),
      curves: [
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "D1", line: D1, label: sym("D", 1), stage: 0, ghostAt: 1 },
        {
          id: "D2",
          line: D2,
          label: sym("D", 2),
          stage: 1,
          tone: "new",
          ghostAt: 2,
          from: { dx: -12, dy: 0 },
        },
        { id: "D3", line: D3, label: sym("D", 3), stage: 2, tone: "new", from: { dx: -32, dy: 0 } },
      ],
      dots: [
        { at: e1, on: ["D1", "S"], stage: 0 },
        { at: e2, on: ["D2", "S"], stage: 1 },
        { at: e3, on: ["D3", "S"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("L", 1), toY: sym("W", 1), stage: 0 },
        { at: e2, toX: sym("L", 2), stage: 1 },
        { at: at(lt, w0), toX: sym("L", "t"), stage: 2 },
        { at: e3, toX: sym("L", 3), toY: sym("W", 3), stage: 2 },
      ],
      facts: { p1: e1.y, p2: e3.y, q1: e1.x, q2: e3.x },
      claims: { price: "up", quantity: "up" },
      checks: [
        {
          what: "employment grows with no rise in the wage while surplus labour lasts",
          a: e2.y,
          b: e1.y,
          tol: 1e-9,
        },
        {
          what: "employment at the second step is higher than at the first",
          a: e2.x > e1.x ? 1 : 0,
          b: 1,
        },
        { what: "past the turning point the wage rises", a: e3.y > w0 && e3.x > lt ? 1 : 0, b: 1 },
        {
          what: "the first two equilibria are before the turning point",
          a: e2.x < lt ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_lewis_0", nm), L("dg_lewis_1", nm), L("dg_lewis_2", nm)],
    },
    nm,
  );
}

export const DEV_SCENARIOS = {
  "dev.lorenz_gini": lorenz,
  "dev.laffer_curve": laffer,
  "dev.kuznets_curve": kuznets,
  "dev.lewis_model": lewis,
};
