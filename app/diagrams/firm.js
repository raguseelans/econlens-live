// Diagrams about the firm: costs and revenue, perfect competition, monopoly, monopolistic competition, natural monopoly
// and the kinked demand curve. Every one is computed from the same cost functions, so the curves relate to each other
// exactly as the theory says: marginal cost cuts average variable cost and average total cost at their lowest points
// (it is the slope of the total cost curve), marginal revenue is twice as steep as a straight demand curve, and so on.
import { at, done, firmAxes, integrate, solveRising, sym, T } from "./common.js";
import { line, polyline, sample } from "./geometry.js";

// Short-run costs from a cubic total variable cost, TVC = a q - b q^2 + c q^3, and fixed costs F.
export const COST = { a: 38, b: 0.8, c: 0.01, F: 907.5 };
export const AVC = (q) => COST.a - COST.b * q + COST.c * q * q;
export const MC = (q) => COST.a - 2 * COST.b * q + 3 * COST.c * q * q;
export const ATC = (q) => COST.F / q + AVC(q);
export const AFC = (q) => COST.F / q;
export const Q_MIN_AVC = COST.b / (2 * COST.c); // where MC cuts AVC: 40
export const Q_MIN_ATC = 55; // where MC cuts ATC: F = q^2 (2 c q - b)

export const mcCurve = (dy = 0) => sample((q) => MC(q) + dy, 2, 90, 0.5);
export const atcCurve = () => sample(ATC, 12, 90, 0.5);
export const avcCurve = () => sample(AVC, 2, 90, 0.5);
const afcCurve = () => sample(AFC, 12, 90, 0.5);

export const rect = (q, y1, y2) => [
  at(0, Math.min(y1, y2)),
  at(q, Math.min(y1, y2)),
  at(q, Math.max(y1, y2)),
  at(0, Math.max(y1, y2)),
];

// ---------------------------------------------------------------- the cost curves
function costCurves(L) {
  const nm = { Q1: "Q1", Q2: "Q2" };
  const e1 = at(Q_MIN_AVC, AVC(Q_MIN_AVC)),
    e2 = at(Q_MIN_ATC, ATC(Q_MIN_ATC));
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        { id: "AVC", line: avcCurve(), label: sym("AVC"), stage: 0 },
        { id: "ATC", line: atcCurve(), label: sym("ATC"), stage: 1 },
        { id: "AFC", line: afcCurve(), label: sym("AFC"), stage: 2 },
      ],
      dots: [
        { at: e1, on: ["MC", "AVC"], stage: 0 },
        { at: e2, on: ["MC", "ATC"], stage: 1 },
      ],
      guides: [
        { at: e1, toX: sym("Q", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), stage: 1 },
      ],
      facts: { q1: e1.x, q2: e2.x },
      claims: {},
      checks: [
        { what: "MC meets AVC at the lowest point of AVC", a: MC(Q_MIN_AVC), b: AVC(Q_MIN_AVC) },
        {
          what: "the slope of AVC is zero where MC cuts it",
          a: AVC(Q_MIN_AVC + 1e-4) - AVC(Q_MIN_AVC - 1e-4),
          b: 0,
          tol: 1e-6,
        },
        { what: "MC meets ATC at the lowest point of ATC", a: MC(Q_MIN_ATC), b: ATC(Q_MIN_ATC) },
        {
          what: "the slope of ATC is zero where MC cuts it",
          a: ATC(Q_MIN_ATC + 1e-4) - ATC(Q_MIN_ATC - 1e-4),
          b: 0,
          tol: 1e-5,
        },
        { what: "ATC is AFC plus AVC", a: ATC(30), b: AFC(30) + AVC(30) },
      ],
      captions: [L("dg_cost_0", nm), L("dg_cost_1", nm), L("dg_cost_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- perfect competition: a price taker
const PC = {
  "firm.perfect_competition_profit": ["profit", 55, "dg_pc_profit_1", "dg_pc_profit_2"],
  "firm.perfect_competition_loss": ["loss", 34, "dg_pc_loss_1", "dg_pc_loss_2"],
  "firm.perfect_competition_shutdown": ["shutdown", 18, "dg_pc_shutdown_1", "dg_pc_shutdown_2"],
  "firm.perfect_competition_long_run": ["long", ATC(Q_MIN_ATC), "dg_pc_long_1", ""],
};

function perfect(L, id) {
  const [kind, p, k1, k2] = PC[id];
  const q = solveRising(MC, p, Q_MIN_AVC - 14, 120); // MC = MR on the rising part of MC
  const c = kind === "shutdown" ? AVC(q) : ATC(q);
  const e = at(q, p),
    ec = at(q, c);
  const nm = { P1: "P1", Q1: "Q1", C1: "C1" };
  const profit = (x) => (p - ATC(x)) * x;
  const showAvc = kind === "loss" || kind === "shutdown";
  const areas =
    kind === "long"
      ? []
      : [
          {
            poly: rect(q, p, c),
            tone: kind === "profit" ? "b" : "loss",
            stage: 2,
            expect: Math.abs(p - c) * q,
          },
        ];
  const legend =
    kind === "long"
      ? []
      : [
          {
            tone: kind === "profit" ? "b" : "loss",
            text: L(
              kind === "profit"
                ? "dg_legend_profit"
                : kind === "loss"
                  ? "dg_legend_loss"
                  : "dg_legend_loss_avc",
            ),
            stage: 2,
          },
        ];
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        {
          id: "ATC",
          line: atcCurve(),
          label: sym("ATC"),
          labelDy: kind === "profit" ? -10 : 0,
          stage: 0,
        },
        ...(showAvc ? [{ id: "AVC", line: avcCurve(), label: sym("AVC"), stage: 0 }] : []),
        { id: "AR", line: line(p, 0), label: T("AR=MR"), stage: 0 },
      ],
      areas,
      dots: [
        { at: e, on: ["MC", "AR"], stage: 0 },
        { at: ec, on: [kind === "shutdown" ? "AVC" : "ATC"], stage: 1 },
      ],
      guides: [
        {
          at: e,
          toX: sym("Q", 1),
          toY: sym("P", 1),
          nudgeY: kind === "shutdown" ? 6 : 0,
          stage: 0,
        },
        ...(kind === "long"
          ? []
          : [{ at: ec, toY: sym("C", 1), nudgeY: kind === "shutdown" ? -6 : 0, stage: 1 }]),
      ],
      legend,
      facts: { p1: p, q1: q },
      claims: {},
      checks: [
        { what: "the firm produces where MC equals the price", a: MC(q), b: p },
        {
          what: "profit is greatest at that output (no neighbouring output does better)",
          a: profit(q) >= profit(q + 0.5) - 1e-9 && profit(q) >= profit(q - 0.5) - 1e-9 ? 1 : 0,
          b: kind === "shutdown" ? 1 : 1,
        },
        ...(kind === "profit"
          ? [{ what: "the price is above average cost", a: p > ATC(q) ? 1 : 0, b: 1 }]
          : []),
        ...(kind === "loss"
          ? [
              {
                what: "the price is below average cost but above average variable cost",
                a: p < ATC(q) && p > AVC(q) ? 1 : 0,
                b: 1,
              },
            ]
          : []),
        ...(kind === "shutdown"
          ? [
              {
                what: "the price is below the lowest point of AVC",
                a: p < AVC(Q_MIN_AVC) ? 1 : 0,
                b: 1,
              },
            ]
          : []),
        ...(kind === "long"
          ? [
              {
                what: "the price equals average cost at the lowest point of ATC",
                a: p,
                b: ATC(q),
                tol: 1e-6,
              },
            ]
          : []),
      ],
      captions:
        kind === "long" ? [L("dg_pc_0", nm), L(k1, nm)] : [L("dg_pc_0", nm), L(k1, nm), L(k2, nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- monopoly: a price maker
const AR_M = line(95, -0.9),
  MR_M = line(95, -1.8);
const arM = (q) => 95 - 0.9 * q;
const mrM = (q) => 95 - 1.8 * q;

function monopoly(L, keys = ["dg_mono_0", "dg_mono_1", "dg_mono_2"]) {
  const q = solveRising((x) => MC(x) - mrM(x), 0, 1, 100);
  const pm = arM(q),
    c = ATC(q);
  const nm = { AR: "AR", MR: "MR", P1: "P1", Q1: "Q1", C1: "C1" };
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR", line: AR_M, label: sym("AR"), stage: 0 },
        { id: "MR", line: MR_M, label: sym("MR"), stage: 0 },
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        { id: "ATC", line: atcCurve(), label: sym("ATC"), stage: 0 },
      ],
      areas: [{ poly: rect(q, pm, c), tone: "b", stage: 2, expect: (pm - c) * q }],
      dots: [
        { at: at(q, MC(q)), on: ["MC", "MR"], stage: 0 },
        { at: at(q, pm), on: ["AR"], stage: 1 },
        { at: at(q, c), on: ["ATC"], stage: 2 },
      ],
      guides: [
        { at: at(q, MC(q)), toX: sym("Q", 1), stage: 0 },
        { at: at(q, pm), toY: sym("P", 1), stage: 1 },
        { at: at(q, c), toY: sym("C", 1), stage: 2 },
      ],
      legend: [{ tone: "b", text: L("dg_legend_profit"), stage: 2 }],
      facts: { p1: pm, q1: q },
      claims: {},
      checks: [
        { what: "the monopolist produces where MC equals MR", a: MC(q), b: mrM(q) },
        { what: "MR is twice as steep as the straight demand curve", a: MR_M.m, b: 2 * AR_M.m },
        { what: "the price is above average cost (supernormal profit)", a: pm > c ? 1 : 0, b: 1 },
      ],
      captions: keys.map((k) => L(k, nm)),
    },
    nm,
  );
}

// The same monopolist compared with the allocatively efficient output, and the welfare loss between them.
function monopolyWelfare(L) {
  const q1 = solveRising((x) => MC(x) - mrM(x), 0, 1, 100);
  const p1 = arM(q1);
  const q2 = solveRising((x) => MC(x) - arM(x), 0, 1, 100);
  const p2 = arM(q2);
  const nm = { AR: "AR", MR: "MR", P1: "P1", Q1: "Q1", P2: "P2", Q2: "Q2" };
  const poly = [at(q1, p1), at(q1, MC(q1))];
  for (let x = q1 + 0.1; x < q2; x += 0.1) poly.push(at(x, MC(x)));
  poly.push(at(q2, p2));
  const loss = integrate((x) => arM(x) - MC(x), q1, q2);
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR", line: AR_M, label: sym("AR"), stage: 0 },
        { id: "MR", line: MR_M, label: sym("MR"), stage: 0 },
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
      ],
      areas: [{ poly, tone: "loss", stage: 3, expect: loss, tol: 1e-2 }],
      dots: [
        { at: at(q1, p1), on: ["AR"], stage: 1 },
        { at: at(q1, MC(q1)), on: ["MC", "MR"], stage: 1 },
        { at: at(q2, p2), on: ["AR", "MC"], stage: 2 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), stage: 1 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
      ],
      legend: [{ tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 }],
      facts: { p1, p2, q1, q2 },
      claims: { price: "down", quantity: "up" },
      checks: [
        {
          what: "the monopolist's output is below the allocatively efficient output",
          a: q1 < q2 ? 1 : 0,
          b: 1,
        },
        { what: "the monopoly price is above the efficient price", a: p1 > p2 ? 1 : 0, b: 1 },
        { what: "the efficient output is where price (AR) equals MC", a: arM(q2), b: MC(q2) },
      ],
      captions: [
        L("dg_mono_0", { ...nm, C1: "C1" }),
        L("dg_monow_1", nm),
        L("dg_monow_2", nm),
        L("dg_monow_3", nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- monopolistic competition
function monopolisticCompetition(L, id) {
  const long = id === "firm.monopolistic_competition_long_run";
  const q0 = 50;
  let AR, MRl;
  if (long) {
    const slope = -COST.F / (q0 * q0) + (-COST.b + 2 * COST.c * q0); // the slope of ATC at q0
    AR = line(ATC(q0) - slope * q0, slope);
    MRl = line(AR.c, 2 * slope);
  } else {
    AR = line(75, -0.45);
    MRl = line(75, -0.9);
  }
  const mr = (q) => MRl.c + MRl.m * q;
  const q = solveRising((x) => MC(x) - mr(x), 0, 1, 100);
  const p = AR.c + AR.m * q,
    c = ATC(q);
  const nm = { AR: "AR", ATC: "ATC", P1: "P1", Q1: "Q1", C1: "C1" };
  const tangent =
    long &&
    (() => {
      let worst = Infinity;
      for (let x = 14; x <= 90; x += 0.5) worst = Math.min(worst, ATC(x) - (AR.c + AR.m * x));
      return worst;
    })();
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR", line: AR, label: sym("AR"), stage: 0 },
        { id: "MR", line: MRl, label: sym("MR"), stage: 0 },
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        { id: "ATC", line: atcCurve(), label: sym("ATC"), stage: 0 },
      ],
      areas: long ? [] : [{ poly: rect(q, p, c), tone: "b", stage: 2, expect: (p - c) * q }],
      dots: [
        { at: at(q, MC(q)), on: ["MC", "MR"], stage: 1 },
        { at: at(q, p), on: long ? ["AR", "ATC"] : ["AR"], stage: 1 },
        ...(long ? [] : [{ at: at(q, c), on: ["ATC"], stage: 2 }]),
      ],
      guides: [
        { at: at(q, p), toX: sym("Q", 1), toY: sym("P", 1), stage: 1 },
        ...(long ? [] : [{ at: at(q, c), toY: sym("C", 1), stage: 2 }]),
      ],
      legend: long ? [] : [{ tone: "b", text: L("dg_legend_profit"), stage: 2 }],
      facts: { p1: p, q1: q },
      claims: {},
      checks: [
        { what: "the firm produces where MC equals MR", a: MC(q), b: mr(q) },
        ...(long
          ? [
              { what: "the demand curve touches ATC at the chosen output", a: p, b: c, tol: 1e-6 },
              {
                what: "the demand curve never goes above ATC (a tangent)",
                a: tangent > -1e-9 ? 1 : 0,
                b: 1,
              },
            ]
          : [
              {
                what: "the price is above average cost (supernormal profit)",
                a: p > c ? 1 : 0,
                b: 1,
              },
            ]),
        {
          what: "the demand curve is flatter than a monopolist's",
          a: Math.abs(AR.m) < 0.9 ? 1 : 0,
          b: 1,
        },
      ],
      captions: long
        ? [L("dg_mc_lr_0", nm), L("dg_mc_lr_1", nm)]
        : [L("dg_mc_sr_0", nm), L("dg_mc_sr_1", nm), L("dg_mc_sr_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- natural monopoly: average cost falls across the whole market
function oneFirmLowestCost(L) {
  const m = 18,
    F = 1500;
  const AC = (q) => m + F / q;
  const AR = line(100, -0.9),
    MRl = line(100, -1.8);
  const ar = (q) => 100 - 0.9 * q;
  const q1 = (100 - m) / 1.8,
    p1 = ar(q1),
    c1 = AC(q1);
  let lo = q1,
    hi = 99;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (ar(mid) > AC(mid)) lo = mid;
    else hi = mid;
  }
  const q2 = lo,
    p2 = ar(q2);
  const q3 = (100 - m) / 0.9,
    p3 = m,
    c3 = AC(q3);
  const nm = { AC: "AC", MC: "MC", P1: "P1", P2: "P2", P3: "P3", Q1: "Q1", Q2: "Q2", Q3: "Q3" };
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR", line: AR, label: sym("AR"), labelDy: -10, stage: 0 },
        { id: "MR", line: MRl, label: sym("MR"), stage: 0 },
        { id: "MC", line: line(m, 0), label: sym("MC"), stage: 0 },
        { id: "AC", line: sample(AC, 18, 90, 0.5), label: sym("AC"), stage: 0 },
      ],
      areas: [
        { poly: rect(q1, p1, c1), tone: "b", stage: 1, expect: (p1 - c1) * q1 },
        { poly: rect(q3, p3, c3), tone: "loss", stage: 3, expect: (c3 - p3) * q3 },
      ],
      dots: [
        { at: at(q1, p1), on: ["AR"], stage: 1 },
        { at: at(q1, m), on: ["MR", "MC"], stage: 1 },
        { at: at(q2, p2), on: ["AR", "AC"], stage: 2 },
        { at: at(q3, p3), on: ["AR", "MC"], stage: 3 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), stage: 1 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
        { at: at(q3, p3), toX: sym("Q", 3), toY: sym("P", 3), stage: 3 },
      ],
      legend: [
        { tone: "b", text: L("dg_legend_profit"), stage: 1 },
        { tone: "loss", text: L("dg_legend_loss"), stage: 3 },
      ],
      facts: { p1, q1 },
      claims: {},
      checks: [
        { what: "average cost falls over the whole range shown", a: AC(40) > AC(80) ? 1 : 0, b: 1 },
        { what: "marginal cost is below average cost everywhere", a: m < AC(90) ? 1 : 0, b: 1 },
        { what: "the unregulated monopolist produces where MC equals MR", a: mrAt(q1), b: m },
        {
          what: "price equals average cost at the regulated output",
          a: ar(q2),
          b: AC(q2),
          tol: 1e-6,
        },
        {
          what: "output rises and price falls as regulation gets tighter",
          a: q1 < q2 && q2 < q3 && p1 > p2 && p2 > p3 ? 1 : 0,
          b: 1,
        },
        {
          what: "marginal cost pricing leaves a loss (price below average cost)",
          a: p3 < c3 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_nm_0", nm), L("dg_nm_1", nm), L("dg_nm_2", nm), L("dg_nm_3", nm)],
    },
    nm,
  );
}
const mrAt = (q) => 100 - 1.8 * q;

// ---------------------------------------------------------------- oligopoly: the kinked demand curve
function kinked(L) {
  const qk = 45,
    pk = 60;
  const s1 = 0.3,
    s2 = 1.0;
  const ar1 = (q) => pk + s1 * (qk - q),
    ar2 = (q) => pk - s2 * (q - qk);
  const mr1 = (q) => ar1(0) - 2 * s1 * q, // the upper part of MR, for output up to the kink
    mr2 = (q) => ar2(0) - 2 * s2 * q; // the lower part, beyond it
  const rise = 14;
  const nm = { AR: "AR", MC1: "MC1", MC2: "MC2", P1: "P1", Q1: "Q1" };
  const inGap = (y) => y < mr1(qk) && y > mr2(qk);
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR1", line: polyline([at(2, ar1(2)), at(qk, pk)]), stage: 0 },
        { id: "AR2", line: polyline([at(qk, pk), at(90, ar2(90))]), label: T("AR"), stage: 0 },
        {
          id: "MR1",
          line: polyline([at(2, mr1(2)), at(qk, mr1(qk))]),
          label: T("MR"),
          labelLeft: true,
          labelDy: 11,
          stage: 0,
        },
        { id: "MR2", line: polyline([at(qk, mr2(qk)), at(48, mr2(48))]), stage: 0 },
        { id: "GAP", line: polyline([at(qk, mr1(qk)), at(qk, mr2(qk))]), tone: "ghost", stage: 0 },
        { id: "MC1", line: mcCurve(), label: sym("MC", 1), stage: 0, ghostAt: 1 },
        {
          id: "MC2",
          line: mcCurve(rise),
          label: sym("MC", 2),
          labelLeft: true,
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -rise },
        },
      ],
      dots: [{ at: at(qk, pk), on: ["AR1", "AR2"], stage: 0 }],
      guides: [{ at: at(qk, pk), toX: sym("Q", 1), toY: sym("P", 1), stage: 0 }],
      facts: { p1: pk, q1: qk },
      claims: {},
      checks: [
        {
          what: "the demand curve is steeper below the kink than above it",
          a: s2 > s1 ? 1 : 0,
          b: 1,
        },
        { what: "MR is discontinuous at the kink (a gap)", a: mr1(qk) > mr2(qk) ? 1 : 0, b: 1 },
        { what: "MC passes through the gap at the kink", a: inGap(MC(qk)) ? 1 : 0, b: 1 },
        {
          what: "after costs rise, MC still passes through the gap",
          a: inGap(MC(qk) + rise) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_kink_0", nm), L("dg_kink_1", nm)],
    },
    nm,
  );
}

export const FIRM_SCENARIOS = {
  "firm.cost_curves": costCurves,
  ...Object.fromEntries(Object.keys(PC).map((id) => [id, (L) => perfect(L, id)])),
  "firm.monopoly": (L) => monopoly(L),
  "firm.collusive_oligopoly": (L) => monopoly(L, ["dg_cartel_0", "dg_cartel_1", "dg_cartel_2"]),
  "firm.monopoly_welfare_loss": monopolyWelfare,
  "firm.monopolistic_competition_short_run": (L) =>
    monopolisticCompetition(L, "firm.monopolistic_competition_short_run"),
  "firm.monopolistic_competition_long_run": (L) =>
    monopolisticCompetition(L, "firm.monopolistic_competition_long_run"),
  "firm.natural_monopoly": oneFirmLowestCost,
  "firm.oligopoly_kinked_demand": kinked,
};
