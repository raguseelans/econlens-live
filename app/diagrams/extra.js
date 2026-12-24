// More diagrams: a labour shortage, an overcharge made possible by an information gap, business objectives, a rise in
// demand with a rise in costs, a contestable market, the long-run average cost curve and the shapes of elasticity.
import {
  AD0,
  D0,
  S0,
  SR0,
  at,
  done,
  firmAxes,
  labour,
  macro,
  market,
  plain,
  sym,
  T,
  words,
} from "./common.js";
import { ATC, MC, Q_MIN_ATC, atcCurve, mcCurve, rect } from "./firm.js";
import { line, meet, sample, shift, vertical, xAt, yAt } from "./geometry.js";

// ---------------------------------------------------------------- a labour shortage when labour supply is inelastic
function labourShortage(L) {
  const D = D0(),
    S = line(-30, 1.8); // a steep (inelastic) supply of labour: it takes years to train
  const e = meet(D, S);
  const w1 = 36; // the wage on offer, below the equilibrium wage
  const ld = xAt(D, w1),
    ls = xAt(S, w1);
  const nm = { W1: "W1", W2: "W2", Ld: "Ld", Ls: "Ls", L2: "L2" };
  return done(
    L,
    "dg_kind_labour",
    {
      ...labour(L),
      curves: [
        { id: "D", line: D, label: sym("D", "L"), stage: 0 },
        { id: "S", line: S, label: sym("S", "L"), stage: 0 },
        { id: "W", line: line(w1, 0), tone: "ghost", stage: 0 },
      ],
      dots: [
        { at: at(ld, w1), on: ["D", "W"], stage: 0 },
        { at: at(ls, w1), on: ["S", "W"], stage: 0 },
        { at: e, on: ["D", "S"], stage: 1 },
      ],
      guides: [
        { at: at(ld, w1), toX: sym("L", "d"), toY: sym("W", 1), stage: 0 },
        { at: at(ls, w1), toX: sym("L", "s"), stage: 0 },
        { at: e, toX: sym("L", 2), toY: sym("W", 2), stage: 1 },
      ],
      arrows: [{ from: at(ls, w1), to: at(ld, w1), double: true, stage: 0 }],
      facts: { p1: w1, p2: e.y, q1: ls, q2: e.x },
      claims: { price: "up", quantity: "up" },
      checks: [
        {
          what: "at the wage on offer firms want more workers than are willing to work",
          a: ld > ls ? 1 : 0,
          b: 1,
        },
        {
          what: "labour supply is steeper (less elastic) than labour demand",
          a: S.m > -D.m ? 1 : 0,
          b: 1,
        },
        { what: "the wage on offer is below the equilibrium wage", a: w1 < e.y ? 1 : 0, b: 1 },
        {
          what: "closing the gap by raising the wage adds fewer workers than the shortage",
          a: e.x - ls < ld - ls ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_lshort_0", nm), L("dg_lshort_1", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- an overcharge made possible by an information gap
function overcharge(L) {
  const S = S0();
  const e = meet(line(159.5, -2.4), S); // a steep demand curve: the job has to be done
  const D = line(e.y + 2.4 * e.x, -2.4);
  const p2 = 72;
  const qd = xAt(D, p2);
  const cost = yAt(S, qd);
  const nm = { P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2" };
  const transfer = (p2 - e.y) * qd;
  const loss = 0.5 * (p2 - cost) * (e.x - qd);
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "P", line: line(p2, 0), tone: "new", stage: 1, from: { dx: 0, dy: e.y - p2 } },
      ],
      areas: [
        { poly: rect(qd, e.y, p2), tone: "a", stage: 3, expect: transfer },
        { poly: [at(qd, p2), at(qd, cost), at(e.x, e.y)], tone: "loss", stage: 3, expect: loss },
      ],
      dots: [
        { at: e, on: ["D", "S"], stage: 0 },
        { at: at(qd, p2), on: ["D", "P"], stage: 2 },
      ],
      guides: [
        { at: e, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: at(qd, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
      ],
      legend: [
        { tone: "a", text: L("dg_legend_overcharge"), stage: 3 },
        { tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 },
      ],
      facts: { p1: e.y, p2, q1: e.x, q2: qd },
      claims: { price: "up", quantity: "down" },
      checks: [
        {
          what: "demand is steep (price inelastic) at the equilibrium",
          a: (1 / 2.4) * (e.y / e.x) < 1 ? 1 : 0,
          b: 1,
        },
        {
          what: "the overcharge is what customers pay above the competitive price on the jobs done",
          a: transfer,
          b: (p2 - e.y) * qd,
        },
        { what: "fewer jobs are done than at the competitive price", a: qd < e.x ? 1 : 0, b: 1 },
      ],
      captions: [L("dg_over_0", nm), L("dg_over_1", nm), L("dg_over_2", nm), L("dg_over_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- business objectives: profit, revenue and sales maximisation
function objectives(L) {
  const ar = (q) => 95 - 0.9 * q,
    mr = (q) => 95 - 1.8 * q;
  let lo = 0,
    hi = 100;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (MC(m) < mr(m)) lo = m;
    else hi = m;
  }
  const q1 = (lo + hi) / 2,
    q2 = 95 / 1.8;
  lo = 45;
  hi = 95;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (ar(m) > ATC(m)) lo = m;
    else hi = m;
  }
  const q3 = (lo + hi) / 2;
  const p1 = ar(q1),
    p2 = ar(q2),
    p3 = ar(q3);
  const nm = { Q1: "Q1", Q2: "Q2", Q3: "Q3", P1: "P1", P2: "P2", P3: "P3" };
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR", line: line(95, -0.9), label: sym("AR"), stage: 0 },
        { id: "MR", line: line(95, -1.8), label: sym("MR"), stage: 0 },
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        { id: "ATC", line: atcCurve(), label: sym("ATC"), stage: 0 },
      ],
      areas: [{ poly: rect(q1, p1, ATC(q1)), tone: "b", stage: 1, expect: (p1 - ATC(q1)) * q1 }],
      dots: [
        { at: at(q1, MC(q1)), on: ["MC", "MR"], stage: 1 },
        { at: at(q2, 0), on: ["MR"], stage: 2 },
        { at: at(q2, p2), on: ["AR"], stage: 2 },
        { at: at(q3, p3), on: ["AR", "ATC"], stage: 3 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), stage: 1 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
        { at: at(q3, p3), toX: sym("Q", 3), toY: sym("P", 3), stage: 3 },
      ],
      legend: [{ tone: "b", text: L("dg_legend_profit"), stage: 1 }],
      facts: { p1, q1 },
      claims: {},
      checks: [
        { what: "profit maximisation is where MC equals MR", a: MC(q1), b: mr(q1) },
        { what: "revenue maximisation is where MR is zero", a: mr(q2), b: 0, tol: 1e-9 },
        {
          what: "sales maximisation (normal profit) is where AR equals ATC",
          a: ar(q3),
          b: ATC(q3),
          tol: 1e-6,
        },
        {
          what: "output rises from profit to revenue to sales maximisation, and price falls",
          a: q1 < q2 && q2 < q3 && p1 > p2 && p2 > p3 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_obj_0", nm), L("dg_obj_1", nm), L("dg_obj_2", nm), L("dg_obj_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a rise in demand and a rise in costs together
function demandAndCostsUp(L) {
  const AD1 = AD0(),
    SR1 = SR0(),
    dAD = 26,
    dSR = -12;
  const AD2 = shift(AD1, dAD),
    SR2 = shift(SR1, dSR);
  const e1 = meet(AD1, SR1),
    e2 = meet(AD2, SR2),
    LR = vertical(e1.x);
  const nm = {
    P1: "P1",
    P2: "P2",
    Y1: "Y1",
    Y2: "Y2",
    LRAS: "LRAS",
    A: "AD1",
    B: "SRAS1",
    ...words(L, "up", "up"),
  };
  const above = e2.x > LR.x;
  return done(
    L,
    "dg_kind_macro",
    {
      ...macro(L),
      curves: [
        { id: "LRAS", line: LR, label: sym("LRAS"), stage: 0 },
        { id: "AD1", line: AD1, label: sym("AD", 1), stage: 0, ghostAt: 1 },
        { id: "SRAS1", line: SR1, label: sym("SRAS", 1), stage: 0, ghostAt: 2 },
        {
          id: "AD2",
          line: AD2,
          label: sym("AD", 2),
          stage: 1,
          tone: "new",
          from: { dx: -dAD, dy: 0 },
        },
        {
          id: "SRAS2",
          line: SR2,
          label: sym("SRAS", 2),
          stage: 2,
          tone: "new",
          from: { dx: -dSR, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: ["AD1", "SRAS1", "LRAS"], stage: 0 },
        { at: e2, on: ["AD2", "SRAS2"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Y", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Y", 2), toY: sym("P", 2), stage: 2 },
      ],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: "up", quantity: "up" },
      checks: [
        { what: "the price level rises whichever shift is bigger", a: e2.y > e1.y ? 1 : 0, b: 1 },
        {
          what: "real GDP rises here because the shift in AD outweighs the shift in SRAS",
          a: e2.x > e1.x ? 1 : 0,
          b: 1,
        },
        {
          what: "real GDP is above the full-employment level (a positive output gap)",
          a: above ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_start_macro", nm), L("dg_both_1", nm), L("dg_both_2_above", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a contestable market: the threat of entry forces limit pricing
function contestable(L) {
  // Demand is steep enough that AR meets ATC while average cost is still falling, so the price
  // stays above marginal cost: closer to the allocatively efficient output, but not past it.
  const ar = (q) => 95 - 1.1 * q;
  let lo = 0,
    hi = 100;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (MC(m) < 95 - 2.2 * m) lo = m;
    else hi = m;
  }
  const q1 = (lo + hi) / 2,
    p1 = ar(q1),
    c1 = ATC(q1);
  lo = q1;
  hi = Q_MIN_ATC;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (ar(m) > ATC(m)) lo = m;
    else hi = m;
  }
  const q2 = (lo + hi) / 2,
    p2 = ar(q2);
  const nm = { P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2" };
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR", line: line(95, -1.1), label: sym("AR"), stage: 0 },
        { id: "MR", line: line(95, -2.2), label: sym("MR"), stage: 0 },
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        { id: "ATC", line: atcCurve(), label: sym("ATC"), stage: 0 },
      ],
      areas: [{ poly: rect(q1, p1, c1), tone: "b", stage: 0, gone: 1, expect: (p1 - c1) * q1 }],
      dots: [
        { at: at(q1, p1), on: ["AR"], stage: 0, gone: 1 },
        { at: at(q2, p2), on: ["AR", "ATC"], stage: 1 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), stage: 0, gone: 1 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 1 },
      ],
      legend: [{ tone: "b", text: L("dg_legend_profit"), stage: 0, gone: 1 }],
      facts: { p1, p2, q1, q2 },
      claims: { price: "down", quantity: "up" },
      checks: [
        { what: "the incumbent starts with supernormal profit", a: p1 > c1 ? 1 : 0, b: 1 },
        {
          what: "with the threat of entry it prices where AR equals ATC (normal profit only)",
          a: ar(q2),
          b: ATC(q2),
          tol: 1e-6,
        },
        {
          what: "it moves down its own demand curve: price falls and output rises",
          a: p2 < p1 && q2 > q1 ? 1 : 0,
          b: 1,
        },
        {
          what: "the limit price is still above marginal cost, so output is short of AR = MC",
          a: p2 > MC(q2) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_cont_0", nm), L("dg_cont_1", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- entry takes customers from a firm with market power: its demand shifts left
function entryShiftsDemand(L) {
  const dx = 10;
  const AR1 = line(95, -0.9),
    MR1 = line(95, -1.8);
  const c2 = 95 - 0.9 * dx; // the same demand curve with ten fewer customers at every price
  const AR2 = line(c2, -0.9),
    MR2 = line(c2, -1.8);
  const solve = (mr) => {
    let lo = 0,
      hi = 100;
    for (let i = 0; i < 80; i++) {
      const m = (lo + hi) / 2;
      if (MC(m) < mr(m)) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };
  const q1 = solve((q) => 95 - 1.8 * q),
    q2 = solve((q) => c2 - 1.8 * q);
  const p1 = 95 - 0.9 * q1,
    p2 = c2 - 0.9 * q2;
  const profit1 = (p1 - ATC(q1)) * q1,
    profit2 = (p2 - ATC(q2)) * q2;
  const nm = { P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2", AR1: "AR1", AR2: "AR2" };
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "AR1", line: AR1, label: sym("AR", 1), stage: 0, ghostAt: 1 },
        { id: "MR1", line: MR1, label: sym("MR", 1), stage: 0, ghostAt: 1 },
        { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
        { id: "ATC", line: atcCurve(), label: sym("ATC"), stage: 0 },
        {
          id: "AR2",
          line: AR2,
          label: sym("AR", 2),
          tone: "new",
          stage: 1,
          from: { dx: dx, dy: 0 },
        },
        { id: "MR2", line: MR2, label: sym("MR", 2), labelLeft: true, tone: "new", stage: 1 },
      ],
      areas: [
        { poly: rect(q1, p1, ATC(q1)), tone: "b", stage: 0, gone: 2, expect: profit1 },
        { poly: rect(q2, p2, ATC(q2)), tone: "b", stage: 2, expect: profit2 },
      ],
      dots: [
        { at: at(q1, p1), on: ["AR1"], stage: 0, gone: 2 },
        { at: at(q1, MC(q1)), on: ["MC", "MR1"], stage: 0, gone: 2 },
        { at: at(q2, p2), on: ["AR2"], stage: 2 },
        { at: at(q2, MC(q2)), on: ["MC", "MR2"], stage: 2 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), nudgeX: 6, stage: 0, gone: 2 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), nudgeX: -6, stage: 2 },
      ],
      legend: [{ tone: "b", text: L("dg_legend_profit"), stage: 0 }],
      facts: { p1, p2, q1, q2 },
      claims: { price: "down", quantity: "down" },
      checks: [
        { what: "the firm starts with supernormal profit", a: profit1 > 0 ? 1 : 0, b: 1 },
        {
          what: "entry shifts the demand curve left: fewer sales at every price",
          a: AR2.c < AR1.c && AR2.m === AR1.m ? 1 : 0,
          b: 1,
        },
        {
          what: "marginal revenue is twice as steep as demand, from the same starting point, on both curves",
          a: MR2.m / AR2.m + (MR2.c - AR2.c),
          b: 2,
          tol: 1e-9,
        },
        {
          what: "the firm still produces where MC equals MR",
          a: MC(q2),
          b: c2 - 1.8 * q2,
          tol: 1e-6,
        },
        { what: "total revenue falls", a: p2 * q2 < p1 * q1 ? 1 : 0, b: 1 },
        {
          what: "supernormal profit falls but is still positive (the firm is squeezed, not driven out)",
          a: profit2 < profit1 && profit2 > 0 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_entry_0", nm), L("dg_entry_1", nm), L("dg_entry_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- long-run average cost: economies and diseconomies of scale
function lrac(L) {
  const g = (q) => 25 + 0.028 * Math.pow(q - 55, 2);
  const gp = (q) => 0.056 * (q - 55);
  const k = 0.07;
  const sr = (qi) => (q) => g(qi) + gp(qi) * (q - qi) + k * Math.pow(q - qi, 2);
  const lr = sample(g, 14, 92, 0.5);
  const tangents = [25, 55, 85];
  const nm = { Q1: "Q1" };
  return done(
    L,
    "dg_kind_firm",
    {
      ...firmAxes(L),
      curves: [
        { id: "LR", line: lr, label: sym("LRAC"), labelDy: -12, stage: 0 },
        ...tangents.map((qi, i) => ({
          id: "SR" + i,
          line: sample(sr(qi), Math.max(10, qi - 26), Math.min(92, qi + 26), 0.5),
          label: i === 2 ? sym("SRAC") : undefined,
          labelDy: 12,
          tone: "ghost",
          stage: 1,
        })),
      ],
      dots: [
        { at: at(55, g(55)), on: ["LR"], stage: 2 },
        ...tangents
          .filter((q) => q !== 55)
          .map((qi) => ({ at: at(qi, g(qi)), on: ["LR"], stage: 1 })),
      ],
      guides: [{ at: at(55, g(55)), toX: sym("Q", 1), stage: 2 }],
      notes: [
        { at: at(20, 14), sym: T(L("dg_economies")), stage: 2 },
        { at: at(84, 14), sym: T(L("dg_diseconomies")), stage: 2 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "each short-run curve touches the long-run curve at one output",
          a: tangents.every((qi) => Math.abs(sr(qi)(qi) - g(qi)) < 1e-9) ? 1 : 0,
          b: 1,
        },
        {
          what: "each short-run curve is never below the long-run curve (an envelope)",
          a: tangents.every((qi) => {
            for (let q = 14; q <= 92; q += 1) if (sr(qi)(q) < g(q) - 1e-9) return false;
            return true;
          })
            ? 1
            : 0,
          b: 1,
        },
        {
          what: "the long-run curve has its lowest point at the minimum efficient scale",
          a: g(55) <= Math.min(g(30), g(80)) ? 1 : 0,
          b: 1,
        },
        {
          what: "average cost falls (economies of scale) before it and rises (diseconomies) after it",
          a: g(25) > g(40) && g(85) > g(70) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_lrac_0", nm), L("dg_lrac_1", nm), L("dg_lrac_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the shapes of price elasticity of demand and supply
const ELASTIC = {
  "market.ped_inelastic": ["D", 2.4, "dg_ped_inelastic_1"],
  "market.ped_elastic": ["D", 0.4, "dg_ped_elastic_1"],
  "market.pes_inelastic": ["S", 2.4, "dg_pes_inelastic_1"],
  "market.pes_elastic": ["S", 0.4, "dg_pes_elastic_1"],
};

function elasticity(L, id) {
  const [kind, s, key] = ELASTIC[id];
  const dem = kind === "D";
  const p1 = 50,
    q1 = 50,
    p2 = s > 1 ? 70 : 58;
  const curve = dem ? line(p1 + s * q1, -s) : line(p1 - s * q1, s);
  const q2 = xAt(curve, p2);
  const pctP = (p2 - p1) / ((p1 + p2) / 2),
    pctQ = (q2 - q1) / ((q1 + q2) / 2);
  const e = Math.abs(pctQ / pctP);
  const nm = { C: plain(kind), P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2" };
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [{ id: "C", line: curve, label: sym(kind), stage: 0 }],
      dots: [
        { at: at(q1, p1), on: ["C"], stage: 0 },
        { at: at(q2, p2), on: ["C"], stage: 1 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 1 },
      ],
      facts: { p1, p2, q1, q2 },
      claims: { price: "up", quantity: dem ? "down" : "up" },
      checks: [
        {
          what:
            s > 1
              ? "the proportionate change in quantity is smaller than in price (inelastic, below 1)"
              : "the proportionate change in quantity is bigger than in price (elastic, above 1)",
          a: s > 1 ? (e < 1 ? 1 : 0) : e > 1 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_ela_0", nm), L(key, nm)],
    },
    nm,
  );
}

export const EXTRA_SCENARIOS = {
  "labour.shortage_inelastic_supply": labourShortage,
  "market.overcharge_information_gap": overcharge,
  "firm.business_objectives": objectives,
  "adas.demand_and_costs_up": demandAndCostsUp,
  "firm.contestable_market_entry": contestable,
  "firm.entry_shifts_incumbent_demand": entryShiftsDemand,
  "firm.lrac_economies_of_scale": lrac,
  ...Object.fromEntries(Object.keys(ELASTIC).map((id) => [id, (L) => elasticity(L, id)])),
};
