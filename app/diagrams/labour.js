// Diagrams about the labour market: wage rate against employment. Labour demand is the marginal revenue product of
// labour (MRP); labour supply is the average cost of labour for a monopsonist, whose marginal cost of labour is steeper.
import { D0, S0, at, done, labour, plain, sym, T } from "./common.js";
import { line, meet, shift, xAt, yAt } from "./geometry.js";

// ---------------------------------------------------------------- a shift in labour demand or supply
const SHIFTS = {
  "labour.demand_up": ["D", 1, "dg_lmove_d_right", "up", "up"],
  "labour.demand_down": ["D", -1, "dg_lmove_d_left", "down", "down"],
  "labour.supply_up": ["S", 1, "dg_lmove_s_right", "down", "up"],
  "labour.supply_down": ["S", -1, "dg_lmove_s_left", "up", "down"],
};

function labourShift(L, id) {
  const [mover, dir, key, wantW, wantE] = SHIFTS[id];
  const D1 = D0(),
    S1 = S0(),
    dx = 24 * dir;
  const old = mover === "D" ? D1 : S1,
    nw = shift(old, dx);
  const D = mover === "D" ? nw : D1,
    S = mover === "S" ? nw : S1;
  const e1 = meet(D1, S1),
    e2 = meet(D, S);
  const fixed = mover === "D" ? "S" : "D";
  const name = (c, n) => sym(c, (c === "D" ? "L" : "L") + n);
  const lvl = mover === "D" ? 62 : 64;
  const dw = (v) => L(v === "up" ? "dg_rises" : "dg_falls");
  const nm = {
    A: plain(mover, "L1"),
    B: plain(fixed, "L1"),
    C1: plain(mover, "L1"),
    C2: plain(mover, "L2"),
    P1: "W1",
    P2: "W2",
    Q1: "L1",
    Q2: "L2",
    pd: dw(wantW),
    qd: dw(wantE),
  };
  return done(
    L,
    "dg_kind_labour",
    {
      ...labour(L),
      curves: [
        { id: mover + "1", line: old, label: name(mover, 1), stage: 0, ghostAt: 1 },
        { id: fixed, line: mover === "D" ? S1 : D1, label: sym(fixed, "L1"), stage: 0 },
        {
          id: mover + "2",
          line: nw,
          label: name(mover, 2),
          stage: 1,
          tone: "new",
          from: { dx: -dx, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: [mover + "1", fixed], stage: 0 },
        { at: e2, on: [mover + "2", fixed], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("L", 1), toY: sym("W", 1), stage: 0 },
        { at: e2, toX: sym("L", 2), toY: sym("W", 2), stage: 2 },
      ],
      arrows: [{ from: at(xAt(old, lvl), lvl), to: at(xAt(nw, lvl), lvl), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: wantW, quantity: wantE },
      captions: [L("dg_start_labour", nm), L(key, nm), L("dg_result_labour", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a wage floor: a legal minimum, or a wage a union wins
const MIN_WAGE = { name: "Wmin", c1: "dg_lw_1", c2: "dg_lw_2", note: "dg_unemployment" };
const UNION_WAGE = { name: "Wu", c1: "dg_union_1", c2: "dg_union_2", note: "dg_unemployment" };
const MIN_MPS = { name: "Wmin", c: ["dg_mpsw_0", "dg_mpsw_1", "dg_mpsw_2"] };
const UNION_MPS = { name: "Wu", c: ["dg_mpsw_0", "dg_unionmps_1", "dg_unionmps_2"] };
function minimumWage(L, w = MIN_WAGE) {
  const D = D0(),
    S = S0(),
    e = meet(D, S),
    wmin = 64;
  const ld = xAt(D, wmin),
    ls = xAt(S, wmin);
  const nm = { P1: "W1", Pc: w.name, Ld: "Ld", Ls: "Ls" };
  return done(
    L,
    "dg_kind_labour",
    {
      ...labour(L),
      curves: [
        { id: "D", line: D, label: sym("D", "L"), stage: 0 },
        { id: "S", line: S, label: sym("S", "L"), stage: 0 },
        { id: "C", line: line(wmin, 0), tone: "new", stage: 1, from: { dx: 0, dy: e.y - wmin } },
      ],
      dots: [
        { at: e, on: ["D", "S"], stage: 0 },
        { at: at(ld, wmin), on: ["D", "C"], stage: 2 },
        { at: at(ls, wmin), on: ["S", "C"], stage: 2 },
      ],
      guides: [
        { at: e, toX: sym("L", 1), toY: sym("W", 1), stage: 0 },
        { at: at(ld, wmin), toX: sym("L", "d"), toY: T(w.name), stage: 2 },
        { at: at(ls, wmin), toX: sym("L", "s"), stage: 2 },
      ],
      arrows: [{ from: at(ld, wmin), to: at(ls, wmin), double: true, stage: 2 }],
      notes: [{ at: at((ld + ls) / 2, wmin + 5), sym: T(L(w.note)), stage: 2 }],
      facts: { p1: e.y, p2: wmin, q1: e.x, q2: ld },
      claims: { price: "up", quantity: "down" },
      checks: [
        {
          what: "the minimum wage binds only above the equilibrium wage",
          a: wmin > e.y ? 1 : 0,
          b: 1,
        },
        {
          what: "workers on offer exceed workers wanted at the minimum wage",
          a: ls > ld ? 1 : 0,
          b: 1,
        },
      ],
      captions: [
        L("dg_start_labour", { ...nm, A: "DL", B: "SL", Q1: "L1" }),
        L(w.c1, nm),
        L(w.c2, nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- monopsony: the only buyer of labour
const MRP = line(95, -1), // labour demand
  SL = line(12, 0.8), // labour supply = average cost of labour
  MCL = line(12, 1.6); // marginal cost of labour: twice as steep as supply

function monopsony(L) {
  const ec = meet(MRP, SL);
  const em = meet(MRP, MCL);
  const wm = yAt(SL, em.x); // the wage is read from the supply curve
  const nm = { D: "DL", S: "SL", MC: "MCL", W1: "W1", W2: "W2", L1: "L1", L2: "L2" };
  return done(
    L,
    "dg_kind_labour",
    {
      ...labour(L),
      curves: [
        { id: "D", line: MRP, label: T("D=MRP"), stage: 0 },
        { id: "S", line: SL, label: T("S=ACL"), stage: 0 },
        { id: "MC", line: MCL, label: sym("MCL"), stage: 1, tone: "new" },
      ],
      dots: [
        { at: ec, on: ["D", "S"], stage: 0 },
        { at: em, on: ["D", "MC"], stage: 2 },
        { at: at(em.x, wm), on: ["S"], stage: 2 },
      ],
      guides: [
        { at: ec, toX: sym("L", 1), toY: sym("W", 1), stage: 0 },
        { at: em, toX: sym("L", 2), stage: 2 },
        { at: at(em.x, wm), toY: sym("W", 2), stage: 2 },
      ],
      facts: { p1: ec.y, p2: wm, q1: ec.x, q2: em.x },
      claims: { price: "down", quantity: "down" },
      checks: [
        { what: "marginal cost of labour is twice as steep as supply", a: MCL.m, b: 2 * SL.m },
        {
          what: "the monopsonist hires where MCL equals MRP",
          a: yAt(MCL, em.x),
          b: yAt(MRP, em.x),
        },
        {
          what: "the wage is below the worker's MRP at the monopsony output",
          a: wm < yAt(MRP, em.x) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_mps_0", nm), L("dg_mps_1", nm), L("dg_mps_2", nm)],
    },
    nm,
  );
}

// A minimum wage between the monopsony wage and the competitive wage raises both wages and employment.
function monopsonyMinimumWage(L, w = MIN_MPS) {
  const ec = meet(MRP, SL);
  const em = meet(MRP, MCL);
  const w2 = yAt(SL, em.x);
  const wn = 44;
  const l3 = xAt(SL, wn); // where the minimum wage meets supply
  const nm = { W1: "W1", W2: "W2", Wn: w.name, L2: "L2", L3: "L3" };
  return done(
    L,
    "dg_kind_labour",
    {
      ...labour(L),
      curves: [
        { id: "D", line: MRP, label: T("D=MRP"), stage: 0 },
        { id: "S", line: SL, label: T("S=ACL"), stage: 0 },
        { id: "MC", line: MCL, label: sym("MCL"), stage: 0 },
        { id: "N", line: line(wn, 0), tone: "new", stage: 1, from: { dx: 0, dy: w2 - wn } },
      ],
      dots: [
        { at: em, on: ["D", "MC"], stage: 0 },
        { at: at(em.x, w2), on: ["S"], stage: 0 },
        { at: at(l3, wn), on: ["S", "N"], stage: 2 },
      ],
      guides: [
        { at: em, toX: sym("L", 2), stage: 0 },
        { at: at(em.x, w2), toY: sym("W", 2), stage: 0 },
        { at: at(l3, wn), toX: sym("L", 3), toY: T(w.name), stage: 2 },
        { at: ec, toY: sym("W", 1), nudgeY: -7, stage: 0 },
      ],
      facts: { p1: w2, p2: wn, q1: em.x, q2: l3 },
      claims: { price: "up", quantity: "up" },
      checks: [
        {
          what: "the minimum wage is above the monopsony wage and below the competitive wage",
          a: w2 < wn && wn < ec.y ? 1 : 0,
          b: 1,
        },
        {
          what: "workers are still worth their wage at the new employment (MRP at least the minimum wage)",
          a: yAt(MRP, l3) >= wn ? 1 : 0,
          b: 1,
        },
        {
          what: "the minimum wage meets supply below the competitive employment",
          a: l3 < ec.x ? 1 : 0,
          b: 1,
        },
      ],
      captions: w.c.map((k) => L(k, nm)),
    },
    nm,
  );
}

export const LABOUR_SCENARIOS = {
  ...Object.fromEntries(Object.keys(SHIFTS).map((id) => [id, (L) => labourShift(L, id)])),
  "labour.minimum_wage": (L) => minimumWage(L),
  "labour.union_competitive": (L) => minimumWage(L, UNION_WAGE),
  "labour.monopsony": monopsony,
  "labour.monopsony_minimum_wage": (L) => monopsonyMinimumWage(L),
  "labour.union_monopsony": (L) => monopsonyMinimumWage(L, UNION_MPS),
};
