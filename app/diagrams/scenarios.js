// The closed catalogue of diagrams. Each scenario is a small model (curves in a 0-100 box) from which the whole figure
// is computed: where the curves meet, the guides to the axes, the shaded areas, and the order they appear in.
// A writer picks a scenario by id; nobody places a curve by hand. Curve and point names (D1, P2) are notation;
// every word (axis names, captions, the alt text) is looked up from the curriculum config through `L`.
// The alt text is the caption of every step read in order, so it cannot disagree with the drawing.
import { line, meet, shift, vertical, xAt, yAt } from "./geometry.js";

import {
  AD0,
  D0,
  S0,
  SR0,
  YFE,
  at,
  costsBenefits,
  dirOf,
  done,
  keynesianAS,
  macro,
  market,
  plain,
  sym,
  T,
  words,
} from "./common.js";
import { FIRM_SCENARIOS } from "./firm.js";
import { LABOUR_SCENARIOS } from "./labour.js";
import { TRADE_SCENARIOS } from "./trade.js";
import { DEV_SCENARIOS } from "./dev.js";
import { EXTRA_SCENARIOS } from "./extra.js";
import { MULTI_SCENARIOS } from "./multi.js";
import { PHILLIPS_SCENARIOS } from "./phillips.js";
import { POLICY_SCENARIOS } from "./policy.js";
import { MARKETS_SCENARIOS } from "./markets.js";
import { THEORY_SCENARIOS } from "./theory.js";
import { ECON_SCENARIOS } from "./econ.js";

// ---------------------------------------------------------------- supply and demand: one curve shifts
const MARKET_SHIFTS = {
  "market.demand_up": ["D", 1, "dg_move_d_right", "up", "up"],
  "market.demand_down": ["D", -1, "dg_move_d_left", "down", "down"],
  "market.supply_up": ["S", 1, "dg_move_s_right", "down", "up"],
  "market.supply_down": ["S", -1, "dg_move_s_left", "up", "down"],
};

function marketShift(L, id) {
  const [mover, dir, key, wantP, wantQ] = MARKET_SHIFTS[id];
  const D1 = D0(),
    S1 = S0(),
    dx = 24 * dir;
  const old = mover === "D" ? D1 : S1,
    nw = shift(old, dx);
  const D = mover === "D" ? nw : D1,
    S = mover === "S" ? nw : S1;
  const e1 = meet(D1, S1),
    e2 = meet(D, S);
  const fixedName = mover === "D" ? "S" : "D";
  const lvl = mover === "D" ? 62 : 64;
  const nm = {
    A: plain(mover, 1),
    B: fixedName,
    C1: plain(mover, 1),
    C2: plain(mover, 2),
    P1: "P1",
    P2: "P2",
    Q1: "Q1",
    Q2: "Q2",
    ...words(L, wantP, wantQ),
  };
  const fixed = { id: fixedName, line: mover === "D" ? S1 : D1, label: sym(fixedName), stage: 0 };
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: mover + "1", line: old, label: sym(mover, 1), stage: 0, ghostAt: 1 },
        fixed,
        {
          id: mover + "2",
          line: nw,
          label: sym(mover, 2),
          stage: 1,
          tone: "new",
          from: { dx: -dx, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: [mover + "1", fixedName], stage: 0 },
        { at: e2, on: [mover + "2", fixedName], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
      ],
      arrows: [{ from: at(xAt(old, lvl), lvl), to: at(xAt(nw, lvl), lvl), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: wantP, quantity: wantQ },
      captions: [L("dg_start_market", nm), L(key, nm), L("dg_result_market", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- AD/AS (classical view): AD or SRAS shifts
const MACRO_SHIFTS = {
  "adas.demand_pull": ["AD", 1, "dg_move_ad_right", "up", "up", "dg_tag_demand_pull"],
  "adas.demand_down": ["AD", -1, "dg_move_ad_left", "down", "down", ""],
  "adas.cost_push": ["SRAS", -1, "dg_move_sras_left", "up", "down", "dg_tag_cost_push"],
  "adas.supply_up": ["SRAS", 1, "dg_move_sras_right", "down", "up", ""],
};

function macroShift(L, id) {
  const [mover, dir, key, wantP, wantQ, tag] = MACRO_SHIFTS[id];
  const AD1 = AD0(),
    SR1 = SR0(),
    dx = 18 * dir;
  const old = mover === "AD" ? AD1 : SR1,
    nw = shift(old, dx);
  const AD = mover === "AD" ? nw : AD1,
    SR = mover === "SRAS" ? nw : SR1;
  const e1 = meet(AD1, SR1),
    e2 = meet(AD, SR),
    LR = vertical(e1.x);
  const fixedName = mover === "AD" ? "SRAS" : "AD";
  const lvl = mover === "AD" ? 84 : 40;
  const above = e2.x > LR.x;
  const nm = {
    A: plain(mover, 1),
    B: fixedName,
    C1: plain(mover, 1),
    C2: plain(mover, 2),
    P1: "P1",
    P2: "P2",
    Y1: "Y1",
    Y2: "Y2",
    LRAS: "LRAS",
    ...words(L, wantP, wantQ),
  };
  const fixedCurve =
    mover === "AD"
      ? { id: "SRAS", line: SR1, label: sym("SRAS"), stage: 0 }
      : { id: "AD", line: AD1, label: sym("AD"), stage: 0 };
  return done(
    L,
    "dg_kind_macro",
    {
      ...macro(L),
      curves: [
        { id: "LRAS", line: LR, label: sym("LRAS"), stage: 0 },
        { id: mover + "1", line: old, label: sym(mover, 1), stage: 0, ghostAt: 1 },
        fixedCurve,
        {
          id: mover + "2",
          line: nw,
          label: sym(mover, 2),
          stage: 1,
          tone: "new",
          from: { dx: -dx, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: [mover + "1", fixedName, "LRAS"], stage: 0 },
        { at: e2, on: [mover + "2", fixedName], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Y", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Y", 2), toY: sym("P", 2), stage: 2 },
      ],
      arrows: [{ from: at(xAt(old, lvl), lvl), to: at(xAt(nw, lvl), lvl), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: wantP, quantity: wantQ },
      captions: [
        L("dg_start_macro", nm),
        L(key, nm),
        [
          L("dg_result_macro", nm),
          L(above ? "dg_gap_above" : "dg_gap_below", nm),
          tag ? L(tag) : "",
        ]
          .filter(Boolean)
          .join(" "),
      ],
    },
    nm,
  );
}

// Long-run growth: LRAS (and with it SRAS) shifts right; the price level is lower at the new long-run equilibrium.
function lrasUp(L) {
  const AD = AD0(),
    SR1 = SR0(),
    LR1 = vertical(50),
    dxL = 16;
  const e1 = meet(AD, SR1),
    LR2 = shift(LR1, dxL);
  const e2 = at(LR2.x, yAt(AD, LR2.x));
  const SR2 = line(e2.y - SR1.m * e2.x, SR1.m);
  const dxS = (SR1.c - SR2.c) / SR1.m;
  const nm = {
    P1: "P1",
    P2: "P2",
    Y1: "Y1",
    Y2: "Y2",
    L1: "LRAS1",
    L2: "LRAS2",
    S1: "SRAS1",
    S2: "SRAS2",
    ...words(L, "down", "up"),
  };
  return done(
    L,
    "dg_kind_macro",
    {
      ...macro(L),
      curves: [
        { id: "AD", line: AD, label: sym("AD"), stage: 0 },
        { id: "LRAS1", line: LR1, label: sym("LRAS", 1), stage: 0, ghostAt: 1 },
        { id: "SRAS1", line: SR1, label: sym("SRAS", 1), stage: 0, ghostAt: 1 },
        {
          id: "LRAS2",
          line: LR2,
          label: sym("LRAS", 2),
          stage: 1,
          tone: "new",
          from: { dx: -dxL, dy: 0 },
        },
        {
          id: "SRAS2",
          line: SR2,
          label: sym("SRAS", 2),
          stage: 1,
          tone: "new",
          from: { dx: -dxS, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: ["AD", "SRAS1", "LRAS1"], stage: 0 },
        { at: e2, on: ["AD", "SRAS2", "LRAS2"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Y", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Y", 2), toY: sym("P", 2), stage: 2 },
      ],
      arrows: [{ from: at(50, 22), to: at(66, 22), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: "down", quantity: "up" },
      captions: [
        L("dg_start_macro", { ...nm, A: "AD", B: "SRAS1", LRAS: "LRAS1" }),
        L("dg_lras_1", nm),
        L("dg_lras_2", nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- AD/AS (Keynesian view): the AS curve is flat, then rises, then is vertical
function keynesianSpare(L) {
  const AS = keynesianAS(),
    AD1 = line(70.4, -2.2),
    AD2 = shift(AD1, 34);
  const e1 = meet(AD1, AS),
    e2 = meet(AD2, AS);
  const nm = {
    A: "AD1",
    B: "AS",
    C1: "AD1",
    C2: "AD2",
    AD1: "AD1",
    AS: "AS",
    P1: "P1",
    P2: "P2",
    Y1: "Y1",
    Y2: "Y2",
    Yfe: "Yfe",
  };
  return done(
    L,
    "dg_kind_macro",
    {
      ...macro(L),
      curves: [
        { id: "AS", line: AS, label: sym("AS"), stage: 0 },
        { id: "AD1", line: AD1, label: sym("AD", 1), labelLeft: true, stage: 0, ghostAt: 1 },
        {
          id: "AD2",
          line: AD2,
          label: sym("AD", 2),
          labelLeft: true,
          stage: 1,
          tone: "new",
          from: { dx: -34, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: ["AD1", "AS"], stage: 0 },
        { at: e2, on: ["AD2", "AS"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Y", 1), toY: sym("P", 1), stage: 0 },
        { at: at(YFE, yAt(AS, YFE - 1e-6)), toX: T("Yfe"), stage: 0 },
        { at: e2, toX: sym("Y", 2), toY: sym("P", 2), stage: 2 },
      ],
      arrows: [{ from: at(xAt(AD1, 40), 40), to: at(xAt(AD2, 40), 40), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: "up", quantity: "up" },
      captions: [L("dg_k_spare_0", nm), L("dg_move_ad_right", nm), L("dg_k_spare_2", nm)],
    },
    nm,
  );
}

function keynesianFull(L) {
  const AS = keynesianAS(),
    AD1 = line(183, -1.5),
    AD2 = shift(AD1, 10);
  const e1 = meet(AD1, AS),
    e2 = meet(AD2, AS);
  const nm = {
    A: "AD1",
    B: "AS",
    C1: "AD1",
    C2: "AD2",
    AD1: "AD1",
    AS: "AS",
    P1: "P1",
    P2: "P2",
    Y1: "Yfe",
    Y2: "Yfe",
    Yfe: "Yfe",
  };
  return done(
    L,
    "dg_kind_macro",
    {
      ...macro(L),
      curves: [
        { id: "AS", line: AS, label: sym("AS"), stage: 0 },
        { id: "AD1", line: AD1, label: sym("AD", 1), stage: 0, ghostAt: 1 },
        {
          id: "AD2",
          line: AD2,
          label: sym("AD", 2),
          stage: 1,
          tone: "new",
          from: { dx: -10, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: ["AD1", "AS"], stage: 0 },
        { at: e2, on: ["AD2", "AS"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: T("Yfe"), toY: sym("P", 1), stage: 0 },
        { at: e2, toY: sym("P", 2), stage: 2 },
      ],
      arrows: [{ from: at(xAt(AD1, 66), 66), to: at(xAt(AD2, 66), 66), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: "up", quantity: "same" },
      captions: [L("dg_k_full_0", nm), L("dg_move_ad_right", nm), L("dg_k_full_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- tax and subsidy: supply moves by the amount; who bears or gets it
const INTERVENTIONS = {
  "market.tax": ["tax", 1, 26, ["dg_tax_1", "dg_tax_2", "dg_tax_3"], ""],
  "market.tax_inelastic_demand": [
    "tax",
    2.4,
    26,
    ["dg_tax_1", "dg_tax_2", "dg_tax_3"],
    "dg_tax_inelastic_note",
  ],
  "market.tax_elastic_demand": [
    "tax",
    0.45,
    26,
    ["dg_tax_1", "dg_tax_2", "dg_tax_3"],
    "dg_tax_elastic_note",
  ],
  "market.subsidy": ["subsidy", 1, 26, ["dg_subsidy_1", "dg_subsidy_2", "dg_subsidy_3"], ""],
};

function intervention(L, id) {
  const [kind, ds, amt, keys, noteKey] = INTERVENTIONS[id];
  const sign = kind === "tax" ? 1 : -1;
  const S1 = S0(),
    e1 = meet(D0(), S1);
  const D = line(e1.y + ds * e1.x, -ds); // the demand curve through the same starting equilibrium
  const S2 = shift(S1, 0, sign * amt);
  const e = meet(D, S1),
    e2 = meet(D, S2);
  const pc = e2.y, // what consumers pay
    pp = yAt(S1, e2.x); // what producers receive per unit, after a tax or with a subsidy
  const lo = (a, b) => Math.min(a, b);
  const rect = (y1, y2) => [
    at(0, lo(y1, y2)),
    at(e2.x, lo(y1, y2)),
    at(e2.x, Math.max(y1, y2)),
    at(0, Math.max(y1, y2)),
  ];
  const nm = { S1: "S1", S2: "S2", P1: "P1", P2: "P2", P3: "P3", Q1: "Q1", Q2: "Q2" };
  const ax = 62;
  const consumers = Math.abs(pc - e.y) * e2.x,
    producers = Math.abs(pp - e.y) * e2.x,
    loss = 0.5 * amt * Math.abs(e.x - e2.x);
  const extra = noteKey ? [L(noteKey)] : [];
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S1", line: S1, label: sym("S", 1), stage: 0 },
        {
          id: "S2",
          line: S2,
          label: sym("S", 2),
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -sign * amt },
        },
      ],
      areas: [
        { poly: rect(e.y, pc), tone: "a", stage: 3, expect: consumers },
        { poly: rect(e.y, pp), tone: "b", stage: 3, expect: producers },
        { poly: [at(e.x, e.y), at(e2.x, pc), at(e2.x, pp)], tone: "loss", stage: 3, expect: loss },
      ],
      dots: [
        { at: e, on: ["D", "S1"], stage: 0 },
        { at: e2, on: ["D", "S2"], stage: 2 },
        { at: at(e2.x, pp), on: ["S1"], stage: 2 },
      ],
      guides: [
        { at: e, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
        { at: at(e2.x, pp), toY: sym("P", 3), stage: 2 },
      ],
      arrows: [{ from: at(ax, yAt(S1, ax)), to: at(ax, yAt(S2, ax)), stage: 1 }],
      legend: [
        {
          tone: "a",
          text: L(kind === "tax" ? "dg_legend_consumers_tax" : "dg_legend_consumers"),
          stage: 3,
        },
        {
          tone: "b",
          text: L(kind === "tax" ? "dg_legend_producers_tax" : "dg_legend_producers"),
          stage: 3,
        },
        { tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 },
      ],
      facts: { p1: e.y, p2: pc, p3: pp, q1: e.x, q2: e2.x, amount: amt },
      claims: { price: kind === "tax" ? "up" : "down", quantity: kind === "tax" ? "down" : "up" },
      checks: [
        {
          what: "the producers' price is the consumers' price less the tax, or plus the subsidy",
          a: Math.abs(pc - pp),
          b: amt,
        },
        {
          what: "the two shares add up to the whole tax revenue or subsidy cost",
          a: consumers + producers,
          b: amt * e2.x,
        },
        {
          what: "the welfare loss is half the amount times the change in output",
          a: loss,
          b: 0.5 * amt * Math.abs(e.x - e2.x),
        },
        ...(id === "market.tax_inelastic_demand"
          ? [
              {
                what: "inelastic demand: consumers bear the larger share",
                a: consumers > producers ? 1 : 0,
                b: 1,
              },
            ]
          : []),
        ...(id === "market.tax_elastic_demand"
          ? [
              {
                what: "elastic demand: producers bear the larger share",
                a: producers > consumers ? 1 : 0,
                b: 1,
              },
            ]
          : []),
      ],
      captions: [
        L("dg_start_market", { ...nm, A: "D", B: "S1" }),
        L(keys[0], nm),
        L(keys[1], nm),
        [L(keys[2], nm), ...extra].join(" "),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- consumer and producer surplus
function surplus(L) {
  const D = D0(),
    S = S0(),
    e = meet(D, S);
  const nm = { P1: "P1", Q1: "Q1", D: "D", S: "S" };
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
      ],
      areas: [
        {
          poly: [at(0, e.y), at(0, yAt(D, 0)), at(e.x, e.y)],
          tone: "a",
          stage: 1,
          expect: 0.5 * (yAt(D, 0) - e.y) * e.x,
        },
        {
          poly: [at(0, yAt(S, 0)), at(0, e.y), at(e.x, e.y)],
          tone: "b",
          stage: 2,
          expect: 0.5 * (e.y - yAt(S, 0)) * e.x,
        },
      ],
      dots: [{ at: e, on: ["D", "S"], stage: 0 }],
      guides: [{ at: e, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 }],
      legend: [
        { tone: "a", text: L("dg_legend_cs"), stage: 1 },
        { tone: "b", text: L("dg_legend_ps"), stage: 2 },
      ],
      facts: { p1: e.y, q1: e.x },
      claims: {},
      captions: [L("dg_surplus_0", nm), L("dg_surplus_1", nm), L("dg_surplus_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a maximum or minimum price
const CONTROLS = {
  "market.max_price": ["max", 34, "dg_ctl_max_1", "dg_ctl_max_2"],
  "market.min_price": ["min", 64, "dg_ctl_min_1", "dg_ctl_min_2"],
};

function priceControl(L, id) {
  const [kind, pc, key1, key2] = CONTROLS[id];
  const D = D0(),
    S = S0(),
    e = meet(D, S);
  const qs = xAt(S, pc),
    qd = xAt(D, pc);
  const name = kind === "max" ? "Pmax" : "Pmin";
  const nm = { P1: "P1", Q1: "Q1", Pc: name, Qs: "Qs", Qd: "Qd" };
  const traded = Math.min(qs, qd);
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "C", line: line(pc, 0), tone: "new", stage: 1, from: { dx: 0, dy: e.y - pc } },
      ],
      dots: [
        { at: e, on: ["D", "S"], stage: 0 },
        { at: at(qs, pc), on: ["S", "C"], stage: 2 },
        { at: at(qd, pc), on: ["D", "C"], stage: 2 },
      ],
      guides: [
        { at: e, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: at(qs, pc), toX: sym("Q", "s"), toY: T(name), stage: 2 },
        { at: at(qd, pc), toX: sym("Q", "d"), stage: 2 },
      ],
      arrows: [
        { from: at(Math.min(qs, qd), pc), to: at(Math.max(qs, qd), pc), double: true, stage: 2 },
      ],
      notes: [
        {
          at: at((qs + qd) / 2, kind === "max" ? pc - 8 : pc + 5),
          sym: T(L(kind === "max" ? "dg_excess_demand" : "dg_excess_supply")),
          stage: 2,
        },
      ],
      facts: { p1: e.y, p2: pc, q1: e.x, q2: traded },
      claims: { price: kind === "max" ? "down" : "up", quantity: "down" },
      checks: [
        {
          what: "the gap at the controlled price is the excess demand or excess supply",
          a: Math.abs(qd - qs),
          b: Math.abs(xAt(D, pc) - xAt(S, pc)),
        },
        {
          what: "a maximum price binds only below equilibrium, a minimum only above",
          a: kind === "max" ? (pc < e.y ? 1 : 0) : pc > e.y ? 1 : 0,
          b: 1,
        },
      ],
      captions: [
        L("dg_start_market", { ...nm, A: "D", B: "S", pn: "", qn: "" }),
        L(key1, nm),
        L(key2, nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- externalities: private against social, and the welfare loss
const EXTERNALITIES = {
  "market.externality_negative_production": ["production", 1, "dg_ext_negp_1"],
  "market.externality_positive_production": ["production", -1, "dg_ext_posp_1"],
  "market.externality_negative_consumption": ["consumption", -1, "dg_ext_negc_1"],
  "market.externality_positive_consumption": ["consumption", 1, "dg_ext_posc_1"],
  // A gap in information works the same way: what consumers act on (the private benefit) differs from the true benefit.
  "market.information_gap_overconsumption": ["consumption", -1, "dg_info_over_1", "dg_info_0"],
  "market.information_gap_underconsumption": ["consumption", 1, "dg_info_under_1", "dg_info_0"],
};

function externality(L, id) {
  const [side, disp, k, k0 = "dg_ext_0"] = EXTERNALITIES[id]; // disp: the social curve sits this far above (+) or below (-) the private one
  const ext = 22;
  const prod = side === "production";
  const priv = prod ? S0() : D0(),
    other = prod ? D0() : S0(),
    social = shift(priv, 0, disp * ext);
  const pn = prod ? "MPC" : "MPB",
    sn = prod ? "MSC" : "MSB",
    on = prod ? "MPB=MSB" : "MPC=MSC";
  const e1 = meet(priv, other),
    e2 = meet(social, other);
  const f = at(e1.x, yAt(social, e1.x));
  const over = e1.x > e2.x;
  const nm = { A: pn, B: on, MP: pn, MS: sn, P: "P", Q: "Q", Ps: "P*", Qs: "Q*" };
  const loss = 0.5 * ext * Math.abs(e1.x - e2.x);
  return done(
    L,
    "dg_kind_ext",
    {
      ...costsBenefits(L),
      curves: [
        { id: "priv", line: priv, label: T(pn), stage: 0 },
        { id: "other", line: other, label: T(on), stage: 0 },
        {
          id: "social",
          line: social,
          label: T(sn),
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -disp * ext },
        },
      ],
      areas: [{ poly: [e2, e1, f], tone: "loss", stage: 3, expect: loss }],
      dots: [
        { at: e1, on: ["priv", "other"], stage: 0 },
        { at: e2, on: ["social", "other"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: T("Q"), toY: T("P"), stage: 0 },
        { at: e2, toX: T("Q*"), toY: T("P*"), stage: 2 },
      ],
      legend: [{ tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: dirOf(e1.y, e2.y), quantity: over ? "down" : "up" },
      checks: [
        {
          what: "the welfare loss is half the external cost or benefit times the gap in output",
          a: loss,
          b: 0.5 * ext * Math.abs(e1.x - e2.x),
        },
        {
          what: "the social and private curves are the same distance apart at every output",
          a: Math.abs(yAt(social, 10) - yAt(priv, 10)),
          b: ext,
        },
      ],
      captions: [
        L(k0, nm),
        L(k, nm),
        L(over ? "dg_ext_2_over" : "dg_ext_2_under", nm),
        L("dg_ext_3", nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a tariff (a small country that takes the world price)
function tariff(L) {
  const D = D0(),
    S = S0(),
    pw = 26,
    t = 14,
    pt = pw + t;
  const q1 = xAt(S, pw),
    q2 = xAt(S, pt),
    q3 = xAt(D, pt),
    q4 = xAt(D, pw);
  const nm = { Pw: "Pw", Pt: "Pw+t", Q1: "Q1", Q2: "Q2", Q3: "Q3", Q4: "Q4" };
  const producers = ((q1 + q2) / 2) * t,
    revenue = (q3 - q2) * t,
    tri1 = 0.5 * (q2 - q1) * t,
    tri2 = 0.5 * (q4 - q3) * t;
  return done(
    L,
    "dg_kind_tariff",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "W", line: line(pw, 0), label: sym("Pw"), stage: 0, ghostAt: 1 },
        {
          id: "T",
          line: line(pt, 0),
          label: T("Pw+t"),
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -t },
        },
      ],
      areas: [
        {
          poly: [at(0, pw), at(q1, pw), at(q2, pt), at(0, pt)],
          tone: "a",
          stage: 3,
          expect: producers,
        },
        {
          poly: [at(q2, pw), at(q3, pw), at(q3, pt), at(q2, pt)],
          tone: "b",
          stage: 3,
          expect: revenue,
        },
        { poly: [at(q1, pw), at(q2, pt), at(q2, pw)], tone: "loss", stage: 3, expect: tri1 },
        { poly: [at(q3, pw), at(q4, pw), at(q3, pt)], tone: "loss", stage: 3, expect: tri2 },
      ],
      dots: [
        { at: at(q1, pw), on: ["S", "W"], stage: 0 },
        { at: at(q4, pw), on: ["D", "W"], stage: 0 },
        { at: at(q2, pt), on: ["S", "T"], stage: 2 },
        { at: at(q3, pt), on: ["D", "T"], stage: 2 },
      ],
      guides: [
        { at: at(q1, pw), toX: sym("Q", 1), toY: T("Pw"), stage: 0 },
        { at: at(q4, pw), toX: sym("Q", 4), stage: 0 },
        { at: at(q2, pt), toX: sym("Q", 2), toY: T("Pw+t"), stage: 2 },
        { at: at(q3, pt), toX: sym("Q", 3), stage: 2 },
      ],
      arrows: [
        { from: at(q1, pw - 5), to: at(q4, pw - 5), double: true, stage: 0 },
        { from: at(q2, pt - 5), to: at(q3, pt - 5), double: true, stage: 2 },
      ],
      legend: [
        { tone: "a", text: L("dg_legend_domestic_producers"), stage: 3 },
        { tone: "b", text: L("dg_legend_tariff_revenue"), stage: 3 },
        { tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 },
      ],
      facts: { p1: pw, p2: pt, q1: q4 - q1, q2: q3 - q2 },
      claims: { price: "up", quantity: "down" },
      checks: [
        {
          what: "the consumers' loss is the producers' gain plus revenue plus the two triangles",
          a: ((q3 + q4) / 2) * t,
          b: producers + revenue + tri1 + tri2,
        },
        { what: "imports fall when the tariff is put on", a: q3 - q2 < q4 - q1 ? 1 : 0, b: 1 },
        {
          what: "the world price is below the domestic equilibrium price",
          a: pw < meet(D, S).y ? 1 : 0,
          b: 1,
        },
      ],
      captions: [
        L("dg_tariff_0", nm),
        L("dg_tariff_1", nm),
        L("dg_tariff_2", nm),
        L("dg_tariff_3", nm),
      ],
    },
    nm,
  );
}

export const SCENARIOS = {
  ...Object.fromEntries(Object.keys(MARKET_SHIFTS).map((id) => [id, (L) => marketShift(L, id)])),
  "market.surplus": surplus,
  ...Object.fromEntries(Object.keys(INTERVENTIONS).map((id) => [id, (L) => intervention(L, id)])),
  ...Object.fromEntries(Object.keys(CONTROLS).map((id) => [id, (L) => priceControl(L, id)])),
  ...Object.fromEntries(Object.keys(EXTERNALITIES).map((id) => [id, (L) => externality(L, id)])),
  ...Object.fromEntries(Object.keys(MACRO_SHIFTS).map((id) => [id, (L) => macroShift(L, id)])),
  "adas.lras_up": lrasUp,
  "adas.keynesian_spare_capacity": keynesianSpare,
  "adas.keynesian_full_employment": keynesianFull,
  "trade.tariff": tariff,
  ...FIRM_SCENARIOS,
  ...LABOUR_SCENARIOS,
  ...TRADE_SCENARIOS,
  ...DEV_SCENARIOS,
  ...EXTRA_SCENARIOS,
  ...MULTI_SCENARIOS,
  ...PHILLIPS_SCENARIOS,
  ...ECON_SCENARIOS,
  ...POLICY_SCENARIOS,
  ...MARKETS_SCENARIOS,
  ...THEORY_SCENARIOS,
};

export function buildFigure(id, L) {
  const b = SCENARIOS[id];
  return b ? b(L) : null;
}
