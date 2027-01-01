// More supply and demand: moving along a curve, two markets that are linked, loanable funds, economic rent, and trade
// at a world price above the home price. Computed from the same small models as the rest.
import { D0, S0, at, done, labour, market, sym, T } from "./common.js";
import { line, meet, shift, xAt, yAt } from "./geometry.js";

// ---------------------------------------------------------------- one curve shifts, so there is a movement along the other
// [which curve shifts, by how much, the caption keys]
const MOVES = {
  "market.movement_along_demand": ["S", -24, "dg_along_d_1", "dg_along_d_2"],
  "market.movement_along_supply": ["D", 24, "dg_along_s_1", "dg_along_s_2"],
};

function movement(L, id) {
  const [mover, dx, key1, key2] = MOVES[id];
  const D1 = D0(),
    S1 = S0(),
    old = mover === "D" ? D1 : S1,
    nw = shift(old, dx),
    fixed = mover === "D" ? S1 : D1,
    other = mover === "D" ? "S" : "D";
  const e1 = meet(D1, S1),
    e2 = meet(fixed, nw);
  const nm = { P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2" };
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: mover + "1", line: old, label: sym(mover, 1), stage: 0, ghostAt: 1 },
        { id: other, line: fixed, label: sym(other), stage: 0 },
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
        { at: e1, on: [mover + "1", other], stage: 0 },
        { at: e2, on: [mover + "2", other], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
      ],
      // the movement itself, drawn just above the curve that does not shift
      arrows: [
        {
          from: at(e1.x, e1.y + 7),
          to: at(e2.x, e2.y + 7),
          stage: 2,
        },
      ],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: "up", quantity: e2.x > e1.x ? "up" : "down" },
      captions: [
        L("dg_start_market", { A: "D", B: "S", P1: "P1", Q1: "Q1", pn: "", qn: "" }),
        L(key1, nm),
        L(key2, nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- two linked markets, side by side
// [first market's shift, second market's shift, panel titles, captions]
const LINKED = {
  "market.linked_substitutes": [
    ["S", -20],
    ["D", 20],
    "dg_panel_good_a",
    "dg_panel_good_b",
    "dg_link_sub_1",
    "dg_link_sub_2",
  ],
  "market.linked_complements": [
    ["S", -20],
    ["D", -20],
    "dg_panel_good_a",
    "dg_panel_good_b",
    "dg_link_com_1",
    "dg_link_com_2",
  ],
  "market.linked_joint_supply": [
    ["D", 20],
    ["S", 20],
    "dg_panel_good_a",
    "dg_panel_good_b",
    "dg_link_joint_1",
    "dg_link_joint_2",
  ],
  "market.linked_composite_demand": [
    ["D", 20],
    ["S", -20],
    "dg_panel_use_a",
    "dg_panel_use_b",
    "dg_link_comp_1",
    "dg_link_comp_2",
  ],
  "market.linked_derived_demand": [
    ["D", 20],
    ["D", 20],
    "dg_panel_product",
    "dg_panel_input",
    "dg_link_derived_1",
    "dg_link_derived_2",
  ],
};

function linked(L, id) {
  const [first, second, title1, title2, key1, key2] = LINKED[id];
  const panel = (title, [mover, dx], stage) => {
    const D1 = D0(),
      S1 = S0(),
      old = mover === "D" ? D1 : S1,
      nw = shift(old, dx),
      other = mover === "D" ? "S" : "D",
      fixed = mover === "D" ? S1 : D1;
    const e1 = meet(D1, S1),
      e2 = meet(fixed, nw);
    return {
      title: L(title),
      ...market(L),
      curves: [
        { id: mover + "1", line: old, label: sym(mover, 1), stage: 0, ghostAt: stage },
        { id: other, line: fixed, label: sym(other), stage: 0 },
        {
          id: mover + "2",
          line: nw,
          label: sym(mover, 2),
          stage,
          tone: "new",
          from: { dx: -dx, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: [mover + "1", other], stage: 0 },
        { at: e2, on: [mover + "2", other], stage },
      ],
      guides: [
        { at: e1, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), toY: sym("P", 2), stage },
      ],
      move: { p: e2.y - e1.y, q: e2.x - e1.x },
    };
  };
  const a = panel(title1, first, 1),
    b = panel(title2, second, 2);
  return done(
    L,
    "dg_kind_linked",
    {
      panels: [a, b],
      facts: {},
      claims: {},
      checks: [
        { what: "the first market's price rises", a: a.move.p > 0 ? 1 : 0, b: 1 },
        {
          what: "the second market's price moves the way its shift says",
          a: Math.sign(b.move.p),
          b: Math.sign((second[0] === "D" ? 1 : -1) * second[1]),
        },
      ],
      captions: [L("dg_link_0"), L(key1), L(key2)],
    },
    {},
  );
}

// ---------------------------------------------------------------- loanable funds: the rate of interest as a price
const fundsAxes = (L) => ({ x: L("dg_axis_funds"), y: L("dg_axis_interest") });
const FUNDS = {
  "macro.loanable_funds_savings_up": ["S", 24, "dg_funds_save_1", "dg_funds_save_2"],
  "macro.crowding_out": ["D", 24, "dg_funds_crowd_1", "dg_funds_crowd_2"],
};

function funds(L, id) {
  const [mover, dx, key1, key2] = FUNDS[id];
  const D1 = D0(),
    S1 = S0(),
    old = mover === "D" ? D1 : S1,
    nw = shift(old, dx),
    other = mover === "D" ? "S" : "D",
    fixed = mover === "D" ? S1 : D1;
  const e1 = meet(D1, S1),
    e2 = meet(fixed, nw);
  const crowd = id === "macro.crowding_out";
  const qp = xAt(D1, e2.y); // what private borrowers still want at the higher rate
  const nm = { r1: "r1", r2: "r2", Q1: "Q1", Q2: "Q2", Qp: "Qp" };
  return done(
    L,
    "dg_kind_funds",
    {
      ...fundsAxes(L),
      curves: [
        {
          id: mover + "1",
          line: old,
          label: sym(mover, 1),
          stage: 0,
          ghostAt: crowd ? undefined : 1,
        },
        { id: other, line: fixed, label: sym(other), stage: 0 },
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
        { at: e1, on: [mover + "1", other], stage: 0 },
        { at: e2, on: [mover + "2", other], stage: 2 },
        ...(crowd ? [{ at: at(qp, e2.y), on: ["D1"], stage: 2 }] : []),
      ],
      guides: [
        { at: e1, toX: sym("Q", 1), toY: sym("r", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), toY: sym("r", 2), stage: 2 },
        ...(crowd ? [{ at: at(qp, e2.y), toX: sym("Q", "p"), stage: 2 }] : []),
      ],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: crowd ? "up" : "down", quantity: "up" },
      checks: crowd
        ? [{ what: "private borrowing falls at the higher rate", a: qp < e1.x ? 1 : 0, b: 1 }]
        : [],
      captions: [L("dg_funds_0", nm), L(key1, nm), L(key2, nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- transfer earnings and economic rent
function rent(L) {
  const D = D0(),
    S = S0(),
    e = meet(D, S);
  const floor = yAt(S, 0);
  const transfer = (floor + e.y) * e.x * 0.5,
    surplus = (e.y - floor) * e.x * 0.5;
  const nm = { W: "W1", L: "L1" };
  return done(
    L,
    "dg_kind_labour",
    {
      ...labour(L),
      curves: [
        { id: "D", line: D, label: sym("D", "L"), stage: 0 },
        { id: "S", line: S, label: sym("S", "L"), stage: 0 },
      ],
      areas: [
        { poly: [at(0, 0), at(e.x, 0), e, at(0, floor)], tone: "a", stage: 1, expect: transfer },
        { poly: [at(0, floor), e, at(0, e.y)], tone: "b", stage: 2, expect: surplus },
      ],
      dots: [{ at: e, on: ["D", "S"], stage: 0 }],
      guides: [{ at: e, toX: sym("L", 1), toY: sym("W", 1), stage: 0 }],
      legend: [
        { tone: "a", text: L("dg_legend_transfer"), stage: 1 },
        { tone: "b", text: L("dg_legend_rent"), stage: 2 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "transfer earnings and rent add up to the wage bill",
          a: transfer + surplus,
          b: e.x * e.y,
        },
      ],
      captions: [L("dg_rent_0", nm), L("dg_rent_1", nm), L("dg_rent_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- exports at a world price above the home price
const PW = 64,
  SUBSIDY = 12;

function exportsFigure(L, subsidised) {
  const D = D0(),
    S = S0();
  const qd1 = xAt(D, PW),
    qs1 = xAt(S, PW);
  const ps = PW + SUBSIDY,
    qd2 = xAt(D, ps),
    qs2 = xAt(S, ps);
  const nm = { Pw: "Pw", Ps: "Pw+s", Qd: "Qd", Qs: "Qs" };
  const curves = [
    { id: "D", line: D, label: sym("D"), stage: 0 },
    { id: "S", line: S, label: sym("S"), stage: 0 },
    { id: "W", line: line(PW, 0), label: sym("Pw"), stage: subsidised ? 0 : 1 },
  ];
  if (!subsidised) {
    const e = meet(D, S);
    return done(
      L,
      "dg_kind_exports",
      {
        ...market(L),
        curves,
        dots: [
          { at: e, on: ["D", "S"], stage: 0 },
          { at: at(qd1, PW), on: ["D", "W"], stage: 2 },
          { at: at(qs1, PW), on: ["S", "W"], stage: 2 },
        ],
        guides: [
          { at: e, toY: sym("P", 1), toX: sym("Q", 1), stage: 0 },
          { at: at(qd1, PW), toX: sym("Q", "d"), toY: T("Pw"), stage: 2 },
          { at: at(qs1, PW), toX: sym("Q", "s"), stage: 2 },
        ],
        arrows: [{ from: at(qd1, PW + 5), to: at(qs1, PW + 5), double: true, stage: 2 }],
        notes: [{ at: at((qd1 + qs1) / 2, PW + 9), sym: T(L("dg_exports")), stage: 2 }],
        facts: { p1: e.y, p2: PW, q1: e.x, q2: qd1 },
        claims: { price: "up", quantity: "down" },
        checks: [
          { what: "home firms supply more than is bought at home", a: qs1 > qd1 ? 1 : 0, b: 1 },
        ],
        captions: [L("dg_exp_0", nm), L("dg_exp_1", nm), L("dg_exp_2", nm)],
      },
      nm,
    );
  }
  const tri = (SUBSIDY * (qd1 - qd2)) / 2,
    tri2 = (SUBSIDY * (qs2 - qs1)) / 2;
  return done(
    L,
    "dg_kind_exports",
    {
      ...market(L),
      curves: [
        ...curves,
        {
          id: "P",
          line: line(ps, 0),
          label: T("Pw+s"),
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -SUBSIDY },
        },
      ],
      areas: [
        { poly: [at(qd2, ps), at(qd1, PW), at(qd2, PW)], tone: "loss", stage: 3, expect: tri },
        { poly: [at(qs1, PW), at(qs2, ps), at(qs2, PW)], tone: "loss", stage: 3, expect: tri2 },
      ],
      dots: [
        { at: at(qd1, PW), on: ["D", "W"], stage: 0 },
        { at: at(qs1, PW), on: ["S", "W"], stage: 0 },
        { at: at(qd2, ps), on: ["D", "P"], stage: 2 },
        { at: at(qs2, ps), on: ["S", "P"], stage: 2 },
      ],
      guides: [
        { at: at(qd1, PW), toX: sym("Q", 2), toY: T("Pw"), stage: 0 },
        { at: at(qs1, PW), toX: sym("Q", 3), stage: 0 },
        { at: at(qd2, ps), toX: sym("Q", 1), toY: T("Pw+s"), stage: 2 },
        { at: at(qs2, ps), toX: sym("Q", 4), stage: 2 },
      ],
      legend: [{ tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 }],
      facts: { p1: PW, p2: ps, q1: qs1 - qd1, q2: qs2 - qd2 },
      claims: { price: "up", quantity: "up" },
      checks: [{ what: "exports grow with the subsidy", a: qs2 - qd2 > qs1 - qd1 ? 1 : 0, b: 1 }],
      captions: [L("dg_exps_0", nm), L("dg_exps_1", nm), L("dg_exps_2", nm), L("dg_exps_3", nm)],
    },
    nm,
  );
}

export const MARKETS_SCENARIOS = {
  ...Object.fromEntries(Object.keys(MOVES).map((id) => [id, (L) => movement(L, id)])),
  ...Object.fromEntries(Object.keys(LINKED).map((id) => [id, (L) => linked(L, id)])),
  ...Object.fromEntries(Object.keys(FUNDS).map((id) => [id, (L) => funds(L, id)])),
  "labour.economic_rent": rent,
  "trade.free_trade_exports": (L) => exportsFigure(L, false),
  "trade.export_subsidy": (L) => exportsFigure(L, true),
};
