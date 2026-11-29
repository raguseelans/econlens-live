// Diagrams of several panels: a firm selling in two separate markets (price discrimination), and an industry beside one
// of its firms (entry in perfect competition). Each panel is drawn on its own; the steps and captions are shared.
import { at, done, firmAxes, sym, T } from "./common.js";
import { ATC, MC, Q_MIN_ATC, atcCurve, mcCurve, rect } from "./firm.js";
import { line, meet, polyline, shift } from "./geometry.js";
import { solveRising } from "./common.js";

// ---------------------------------------------------------------- third-degree price discrimination
function priceDiscrimination(L) {
  const mc = 25; // marginal cost, constant, so it is also average cost
  const ARa = line(100, -1.5),
    MRa = line(100, -3), // the market with price inelastic demand
    ARb = line(70, -0.5),
    MRb = line(70, -1); // the market with price elastic demand
  const qa = (100 - mc) / 3,
    qb = 70 - mc,
    Q = qa + qb;
  const pa = 100 - 1.5 * qa,
    pb = 70 - 0.5 * qb;
  // marginal revenue for the whole market: add the two markets' quantities at each level of marginal revenue
  const total = [];
  for (let y = 98; y >= 8; y -= 1)
    total.push(at(Math.max(0, (100 - y) / 3) + Math.max(0, 70 - y), y));
  const MRt = polyline(total);
  const profitD = (pa - mc) * qa + (pb - mc) * qb;
  // one price for everyone: the whole-market demand curve is the two added sideways, and its MR is MRt
  const priceAt = (q) => 77.5 - 0.375 * q; // for q above 10 (both markets in)
  const profitS = (q) => (priceAt(q) - mc) * q;
  const ped = (slope, p, q) => (1 / slope) * (p / q);
  const nm = { Q: "Q", Qa: "QA", Qb: "QB", Pa: "PA", Pb: "PB" };
  const panel = (title, AR, MRl, q, p, name, arDy = 0) => ({
    title,
    ...firmAxes(L),
    curves: [
      { id: "AR", line: AR, label: sym("AR"), labelDy: arDy, stage: 0 },
      { id: "MR", line: MRl, label: sym("MR"), stage: 0 },
      { id: "MC", line: line(mc, 0), label: sym("MC"), stage: 0 },
    ],
    areas: [{ poly: rect(q, p, mc), tone: "b", stage: 3, expect: (p - mc) * q }],
    dots: [
      { at: at(q, mc), on: ["MR", "MC"], stage: 1 },
      { at: at(q, p), on: ["AR"], stage: 2 },
    ],
    guides: [
      { at: at(q, mc), toX: sym("Q", name), stage: 1 },
      { at: at(q, p), toY: sym("P", name), stage: 2 },
    ],
  });
  return done(
    L,
    "dg_kind_pd",
    {
      panels: [
        panel(L("dg_panel_pd_a"), ARa, MRa, qa, pa, "A"),
        panel(L("dg_panel_pd_b"), ARb, MRb, qb, pb, "B", -11),
        {
          title: L("dg_panel_pd_total"),
          ...firmAxes(L),
          curves: [
            { id: "MR", line: MRt, label: T("MRtotal"), stage: 0 },
            { id: "MC", line: line(mc, 0), label: sym("MC"), stage: 0 },
          ],
          dots: [{ at: at(Q, mc), on: ["MR", "MC"], stage: 1 }],
          guides: [{ at: at(Q, mc), toX: sym("Q"), stage: 1 }],
        },
      ],
      legend: [{ tone: "b", text: L("dg_legend_profit"), stage: 3 }],
      facts: { p1: pb, p2: pa, q1: qb, q2: qa },
      claims: { price: "up", quantity: "down" },
      checks: [
        {
          what: "in each market MR equals MC at the output chosen",
          a: Math.abs(100 - 3 * qa - mc) + Math.abs(70 - qb - mc),
          b: 0,
        },
        {
          what: "the two outputs add up to the output where whole-market MR equals MC",
          a: qa + qb,
          b: Q,
        },
        {
          what: "the price is higher in the market with the less elastic demand",
          a: pa > pb && ped(1.5, pa, qa) < ped(0.5, pb, qb) ? 1 : 0,
          b: 1,
        },
        {
          what: "charging two prices earns more profit than one price",
          a: profitD > profitS(Q) ? 1 : 0,
          b: 1,
        },
        {
          what: "one price at the same total output is between the two prices",
          a: pb < priceAt(Q) && priceAt(Q) < pa ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_pd_0", nm), L("dg_pd_1", nm), L("dg_pd_2", nm), L("dg_pd_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- perfect competition: entry takes supernormal profit away
function entry(L) {
  const p1 = 55,
    p2 = ATC(Q_MIN_ATC);
  const D = line(110, -0.9);
  const Q1 = (110 - p1) / 0.9,
    Q2 = (110 - p2) / 0.9;
  const S1 = line(p1 - 0.6 * Q1, 0.6);
  const S2 = line(p2 - 0.6 * Q2, 0.6);
  const dx = (S1.c - S2.c) / 0.6;
  const q1 = solveRising(MC, p1, 27, 120);
  const e1 = meet(D, S1),
    e2 = meet(D, S2);
  const profit = (p1 - ATC(q1)) * q1;
  const nm = { P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2", S1: "S1", S2: "S2" };
  return done(
    L,
    "dg_kind_pce",
    {
      panels: [
        {
          title: L("dg_panel_industry"),
          x: L("dg_axis_quantity"),
          y: L("dg_axis_price"),
          curves: [
            { id: "D", line: D, label: sym("D"), stage: 0 },
            { id: "S1", line: S1, label: sym("S", 1), stage: 0, ghostAt: 1 },
            {
              id: "S2",
              line: shift(S1, dx),
              label: sym("S", 2),
              stage: 1,
              tone: "new",
              from: { dx: -dx, dy: 0 },
            },
          ],
          dots: [
            { at: e1, on: ["D", "S1"], stage: 0 },
            { at: e2, on: ["D", "S2"], stage: 2 },
          ],
          guides: [
            { at: e1, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
            { at: e2, toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
          ],
        },
        {
          title: L("dg_panel_firm"),
          ...firmAxes(L),
          curves: [
            { id: "MC", line: mcCurve(), label: sym("MC"), stage: 0 },
            { id: "ATC", line: atcCurve(), label: sym("ATC"), labelDy: 12, stage: 0 },
            { id: "AR1", line: line(p1, 0), label: sym("AR", 1), stage: 0, ghostAt: 2 },
            {
              id: "AR2",
              line: line(p2, 0),
              label: sym("AR", 2),
              stage: 2,
              tone: "new",
              from: { dx: 0, dy: p1 - p2 },
            },
          ],
          areas: [{ poly: rect(q1, p1, ATC(q1)), tone: "b", stage: 0, gone: 2, expect: profit }],
          dots: [
            { at: at(q1, p1), on: ["MC", "AR1"], stage: 0, gone: 2 },
            { at: at(Q_MIN_ATC, p2), on: ["MC", "ATC", "AR2"], stage: 2 },
          ],
          guides: [
            { at: at(q1, p1), toX: sym("q", 1), toY: sym("P", 1), stage: 0, gone: 2 },
            { at: at(Q_MIN_ATC, p2), toX: sym("q", 2), toY: sym("P", 2), stage: 2 },
          ],
        },
      ],
      legend: [{ tone: "b", text: L("dg_legend_profit"), stage: 0, gone: 2 }],
      facts: { p1, p2, q1: Q1, q2: Q2 },
      claims: { price: "down", quantity: "up" },
      checks: [
        { what: "each firm starts with supernormal profit", a: p1 > ATC(q1) ? 1 : 0, b: 1 },
        {
          what: "after entry the price equals the lowest average cost (normal profit)",
          a: e2.y,
          b: ATC(Q_MIN_ATC),
          tol: 1e-6,
        },
        { what: "industry supply shifts right, so it is the same curve moved", a: S1.m, b: S2.m },
        {
          what: "each firm's output falls as the price falls, and industry output rises",
          a: Q_MIN_ATC < q1 && Q2 > Q1 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_pce_0", nm), L("dg_pce_1", nm), L("dg_pce_2", nm)],
    },
    nm,
  );
}

export const MULTI_SCENARIOS = {
  "firm.price_discrimination": priceDiscrimination,
  "firm.perfect_competition_entry": entry,
};
