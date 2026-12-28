// Priority additions: a market away from its equilibrium price, markets with a fixed supply (money, pollution
// permits), the prisoner's dilemma as a grid, and a union wage. Computed from the same small models as the rest.
import { D0, S0, at, done, market, sym, T } from "./common.js";
import { meet, shift, vertical, xAt } from "./geometry.js";

// ---------------------------------------------------------------- the market away from equilibrium
const GAPS = {
  "market.excess_supply": [64, "dg_excess_supply", "dg_gap_supply_1", "dg_gap_supply_2"],
  "market.excess_demand": [34, "dg_excess_demand", "dg_gap_demand_1", "dg_gap_demand_2"],
};

function priceGap(L, id) {
  const [p, noteKey, key1, key2] = GAPS[id];
  const D = D0(),
    S = S0(),
    e = meet(D, S);
  const qd = xAt(D, p),
    qs = xAt(S, p),
    high = p > e.y;
  const nm = { P: "P1", Pe: "P*", Qd: "Qd", Qs: "Qs", Q: "Q*" };
  // the arrows run along each curve from the wrong price back towards equilibrium
  const towards = (q) => q + (e.x - q) * 0.65;
  const along = (curve, q) => ({
    from: at(q, curve.c + curve.m * q),
    to: at(towards(q), curve.c + curve.m * towards(q)),
    stage: 2,
  });
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "P", line: { c: p, m: 0 }, tone: "new", stage: 1 },
      ],
      dots: [
        { at: e, on: ["D", "S"], stage: 0 },
        { at: at(qd, p), on: ["D", "P"], stage: 1 },
        { at: at(qs, p), on: ["S", "P"], stage: 1 },
      ],
      guides: [
        { at: e, toX: T("Q*"), toY: T("P*"), stage: 0 },
        { at: at(qd, p), toX: sym("Q", "d"), stage: 1 },
        { at: at(qs, p), toX: sym("Q", "s"), toY: sym("P", 1), stage: 1 },
      ],
      notes: [{ at: at((qd + qs) / 2, high ? p + 5 : p - 8), sym: T(L(noteKey)), stage: 1 }],
      arrows: [along(D, qd), along(S, qs)],
      facts: { p1: p, p2: e.y },
      claims: { price: high ? "down" : "up" },
      checks: [
        {
          what: "above equilibrium more is supplied than demanded; below it, the reverse",
          a: (high ? qs > qd : qd > qs) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [
        L("dg_start_market", { A: "D", B: "S", P1: "P*", Q1: "Q*", pn: "", qn: "" }),
        L(key1, nm),
        L(key2, nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a downward-sloping demand and a fixed supply
// [which moves, by how much, axis keys, names of the supply and demand curves, kind, price name, captions]
const MONEY = {
  x: "dg_axis_money",
  y: "dg_axis_interest",
  s: "MS",
  d: "MD",
  r: "r",
  kind: "dg_kind_money",
};
const PERMITS = {
  x: "dg_axis_permits",
  y: "dg_axis_permit_price",
  s: "S",
  d: "D",
  r: "P",
  kind: "dg_kind_permits",
};
const FIXED = {
  "macro.money_supply_up": [MONEY, "S", 16, "dg_money_0", "dg_money_s_up_1", "dg_money_s_up_2"],
  "macro.money_supply_down": [
    MONEY,
    "S",
    -16,
    "dg_money_0",
    "dg_money_s_down_1",
    "dg_money_s_down_2",
  ],
  "macro.money_demand_up": [MONEY, "D", 18, "dg_money_0", "dg_money_d_up_1", "dg_money_d_up_2"],
  "market.tradable_permits_cap_cut": [
    PERMITS,
    "S",
    -16,
    "dg_permit_0",
    "dg_permit_1",
    "dg_permit_2",
  ],
};

function fixedSupply(L, id) {
  const [m, mover, dx, key0, key1, key2] = FIXED[id];
  const D1 = D0(),
    S1 = vertical(60);
  const D = mover === "D" ? shift(D1, dx) : D1,
    S = mover === "S" ? shift(S1, dx) : S1;
  const e1 = meet(D1, S1),
    e2 = meet(D, S);
  const moved = mover === "D" ? D : S;
  const nm = { r1: m.r + "1", r2: m.r + "2", Q1: "Q1", Q2: "Q2" };
  const rName = (n) => sym(m.r, n);
  const arrowY = mover === "S" ? 80 : 62;
  const from = mover === "S" ? at(S1.x, arrowY) : at(xAt(D1, arrowY), arrowY),
    to = mover === "S" ? at(S.x, arrowY) : at(xAt(D, arrowY), arrowY);
  return done(
    L,
    m.kind,
    {
      x: L(m.x),
      y: L(m.y),
      curves: [
        {
          id: "D1",
          line: D1,
          label: mover === "D" ? sym(m.d, 1) : sym(m.d),
          stage: 0,
          ghostAt: mover === "D" ? 1 : undefined,
        },
        {
          id: "S1",
          line: S1,
          label: mover === "S" ? sym(m.s, 1) : sym(m.s),
          stage: 0,
          ghostAt: mover === "S" ? 1 : undefined,
        },
        {
          id: mover + "2",
          line: moved,
          label: sym(mover === "S" ? m.s : m.d, 2),
          stage: 1,
          tone: "new",
          from: { dx: -dx, dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: ["D1", "S1"], stage: 0 },
        { at: e2, on: [mover === "S" ? "D1" : "S1", mover + "2"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: mover === "S" ? sym("Q", 1) : sym("Q"), toY: rName(1), stage: 0 },
        { at: e2, toX: mover === "S" ? sym("Q", 2) : undefined, toY: rName(2), stage: 2 },
      ],
      arrows: [{ from, to, stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: {
        price: e2.y > e1.y ? "up" : "down",
        quantity: mover === "D" ? "same" : dx > 0 ? "up" : "down",
      },
      captions: [L(key0, nm), L(key1, nm), L(key2, nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the prisoner's dilemma: two firms, two prices
// payoffs[a][b] = [profit of A, profit of B], with 0 = keep the price high and 1 = cut it
export const PAYOFFS = [
  [
    [6, 6],
    [1, 8],
  ],
  [
    [8, 1],
    [3, 3],
  ],
];

function prisonersDilemma(L) {
  const X = [100, 236],
    Y = [96, 170],
    w = 132,
    h = 70;
  const nodes = [];
  [0, 1].forEach((a) =>
    [0, 1].forEach((b) => {
      const [pa, pb] = PAYOFFS[a][b];
      nodes.push({
        id: `c${a}${b}`,
        x: X[b],
        y: Y[a],
        w,
        h,
        lines: [L("dg_game_a", { n: pa }), L("dg_game_b", { n: pb })],
        mark: a === 1 && b === 1 ? 3 : a === 0 && b === 0 ? 4 : undefined,
      });
    }),
  );
  const head = (x, y, text, stage = 0) => ({ x, y, lines: [text], stage });
  const nm = {
    hh: PAYOFFS[0][0][0],
    ll: PAYOFFS[1][1][0],
    cheat: PAYOFFS[1][0][0],
    left: PAYOFFS[0][1][0],
  };
  return done(
    L,
    "dg_kind_payoff",
    {
      nodes,
      links: [],
      texts: [
        head(234, 40, L("dg_game_firm_b")),
        head(X[0] + w / 2, 72, L("dg_game_high")),
        head(X[1] + w / 2, 72, L("dg_game_low")),
        head(48, 62, L("dg_game_firm_a")),
        head(48, Y[0] + h / 2 + 4, L("dg_game_high")),
        head(48, Y[1] + h / 2 + 4, L("dg_game_low")),
        head(192, 270, L("dg_game_outcome"), 3),
      ],
      checks: [
        {
          what: "cutting the price pays A more whatever B does",
          a: PAYOFFS[1][0][0] > PAYOFFS[0][0][0] && PAYOFFS[1][1][0] > PAYOFFS[0][1][0] ? 1 : 0,
          b: 1,
        },
        {
          what: "cutting the price pays B more whatever A does",
          a: PAYOFFS[0][1][1] > PAYOFFS[0][0][1] && PAYOFFS[1][1][1] > PAYOFFS[1][0][1] ? 1 : 0,
          b: 1,
        },
        {
          what: "both would earn more if both kept the price high",
          a: PAYOFFS[0][0][0] > PAYOFFS[1][1][0] && PAYOFFS[0][0][1] > PAYOFFS[1][1][1] ? 1 : 0,
          b: 1,
        },
      ],
      captions: ["dg_game_0", "dg_game_1", "dg_game_2", "dg_game_3", "dg_game_4"].map((k) =>
        L(k, nm),
      ),
    },
    nm,
  );
}

export const POLICY_SCENARIOS = {
  ...Object.fromEntries(Object.keys(GAPS).map((id) => [id, (L) => priceGap(L, id)])),
  ...Object.fromEntries(Object.keys(FIXED).map((id) => [id, (L) => fixedSupply(L, id)])),
  "firm.prisoners_dilemma": prisonersDilemma,
};
