// Curves that are not supply and demand: marginal utility, the backward-bending supply of labour, the poverty cycle,
// Engel curves, the product of extra workers, the exchange rate and the current account, and external economies.
import { wrapLabel } from "../charts/scale.js";
import { at, D0, done, sym, T } from "./common.js";
import { polyline, sample, shift, vertical, xAt, yAt } from "./geometry.js";

// ---------------------------------------------------------------- diminishing marginal utility and demand
function marginalUtility(L) {
  const MU = D0(),
    p1 = 62,
    p2 = 34,
    q1 = xAt(MU, p1),
    q2 = xAt(MU, p2);
  const nm = { P1: "P1", P2: "P2", Q1: "Q1", Q2: "Q2" };
  return done(
    L,
    "dg_kind_utility",
    {
      x: L("dg_axis_quantity"),
      y: L("dg_axis_utility_price"),
      curves: [{ id: "MU", line: MU, label: T("MU=D"), stage: 0 }],
      dots: [
        { at: at(q1, p1), on: ["MU"], stage: 1 },
        { at: at(q2, p2), on: ["MU"], stage: 2 },
      ],
      guides: [
        { at: at(q1, p1), toX: sym("Q", 1), toY: sym("P", 1), stage: 1 },
        { at: at(q2, p2), toX: sym("Q", 2), toY: sym("P", 2), stage: 2 },
      ],
      facts: { p1, p2, q1, q2 },
      claims: { price: "down", quantity: "up" },
      captions: [L("dg_mu_0", nm), L("dg_mu_1", nm), L("dg_mu_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the backward-bending supply of one worker's hours
function backwardBending(L) {
  const hours = (w) => 70 - 0.022 * (w - 58) * (w - 58);
  const pts = [];
  for (let w = 12; w <= 94; w += 0.5) pts.push(at(hours(w), w));
  const S = polyline(pts);
  const point = (w) => at(hours(w), w);
  const nm = { W1: "W1", W2: "W2", W3: "W3" };
  const a = point(30),
    b = point(58),
    c = point(86);
  return done(
    L,
    "dg_kind_labour",
    {
      x: L("dg_axis_hours"),
      y: L("dg_axis_wage"),
      curves: [{ id: "S", line: S, stage: 0 }],
      notes: [{ at: at(hours(94) - 8, 94), sym: sym("S", "L"), stage: 0 }],
      dots: [
        { at: a, on: ["S"], stage: 0 },
        { at: b, on: ["S"], stage: 1 },
        { at: c, on: ["S"], stage: 2 },
      ],
      guides: [
        { at: a, toX: sym("H", 1), toY: sym("W", 1), stage: 0 },
        { at: b, toX: sym("H", 2), toY: sym("W", 2), stage: 1 },
        { at: c, toY: sym("W", 3), stage: 2 },
      ],
      facts: {},
      claims: {},
      checks: [
        { what: "hours rise with the wage up to the turning point", a: b.x > a.x ? 1 : 0, b: 1 },
        { what: "and fall beyond it", a: c.x < b.x ? 1 : 0, b: 1 },
      ],
      captions: [L("dg_bb_0", nm), L("dg_bb_1", nm), L("dg_bb_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the poverty cycle
function povertyCycle(L) {
  const wrap = (k) => wrapLabel(L(k), 12);
  const box = (id, x, y, key, stage) => ({ id, x, y, w: 116, h: 54, lines: wrap(key), stage });
  const nodes = [
    box("income", 134, 14, "dg_pov_income", 0),
    box("saving", 260, 118, "dg_pov_saving", 1),
    box("invest", 134, 222, "dg_pov_investment", 2),
    box("output", 8, 118, "dg_pov_productivity", 3),
  ];
  const link = (id, from, to, x1, y1, x2, y2, stage) => ({ id, from, to, x1, y1, x2, y2, stage });
  return done(
    L,
    "dg_kind_poverty",
    {
      nodes,
      links: [
        link("a", "income", "saving", 250, 52, 300, 118, 1),
        link("b", "saving", "invest", 300, 172, 250, 236, 2),
        link("c", "invest", "output", 134, 236, 84, 172, 3),
        link("d", "output", "income", 84, 118, 134, 52, 4),
      ],
      texts: [{ x: 192, y: 130, lines: wrapLabel(L("dg_pov_break"), 14), stage: 5 }],
      facts: {},
      claims: {},
      captions: [
        L("dg_pov_0"),
        L("dg_pov_1"),
        L("dg_pov_2"),
        L("dg_pov_3"),
        L("dg_pov_4"),
        L("dg_pov_5"),
      ],
    },
    {},
  );
}

// ---------------------------------------------------------------- Engel curves: how much is bought at each income
function engel(L) {
  const lux = sample((x) => 8 + 0.0115 * x * x, 2, 88, 1),
    need = sample((x) => 14 + 5 * Math.sqrt(x), 2, 88, 1),
    inferior = sample((x) => 72 - 0.64 * x, 2, 88, 1);
  return done(
    L,
    "dg_kind_engel",
    {
      x: L("dg_axis_income"),
      y: L("dg_axis_quantity_demanded"),
      curves: [
        {
          id: "N",
          line: need,
          label: T(L("dg_engel_necessity")),
          stage: 0,
        },
        { id: "L", line: lux, label: T(L("dg_engel_luxury")), stage: 1 },
        {
          id: "I",
          line: inferior,
          label: T(L("dg_engel_inferior")),
          stage: 2,
        },
      ],
      facts: {},
      claims: {},
      checks: [
        { what: "a normal good's curve rises", a: yAt(need, 80) > yAt(need, 20) ? 1 : 0, b: 1 },
        {
          what: "an inferior good's curve falls",
          a: yAt(inferior, 80) < yAt(inferior, 20) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_engel_0"), L("dg_engel_1"), L("dg_engel_2")],
    },
    {},
  );
}

// ---------------------------------------------------------------- total, average and marginal product
const A = 0.0315,
  B = 0.0002386,
  K = 50; // the per-worker panel is drawn 50 times taller than the total
export const TP = (n) => A * n * n - B * n * n * n;
const AP = (n) => A * n - B * n * n;
const MP = (n) => 2 * A * n - 3 * B * n * n;

function product(L) {
  const nMP = A / (3 * B),
    nAP = A / (2 * B),
    nTP = (2 * A) / (3 * B);
  const tp = sample(TP, 2, 90, 0.5),
    ap = sample((n) => K * AP(n), 2, 90, 0.5),
    mp = sample((n) => K * MP(n), 2, 90, 0.5);
  const x = () => L("dg_axis_workers");
  const nm = { N1: "N1", N2: "N2", N3: "N3" };
  return done(
    L,
    "dg_kind_product",
    {
      panels: [
        {
          title: L("dg_panel_total_product"),
          x: x(),
          y: L("dg_axis_total_product"),
          curves: [{ id: "TP", line: tp, label: sym("TP"), stage: 0 }],
          guides: [
            { at: at(nMP, TP(nMP)), toX: sym("N", 1), stage: 1 },
            { at: at(nTP, TP(nTP)), toX: sym("N", 3), stage: 3 },
          ],
          dots: [
            { at: at(nMP, TP(nMP)), on: ["TP"], stage: 1 },
            { at: at(nTP, TP(nTP)), on: ["TP"], stage: 3 },
          ],
        },
        {
          title: L("dg_panel_per_worker"),
          x: x(),
          y: L("dg_axis_per_worker"),
          curves: [
            { id: "AP", line: ap, label: sym("AP"), stage: 0 },
            { id: "MP", line: mp, label: sym("MP"), stage: 0 },
          ],
          guides: [
            { at: at(nMP, K * MP(nMP)), toX: sym("N", 1), stage: 1 },
            { at: at(nAP, K * AP(nAP)), toX: sym("N", 2), stage: 2 },
          ],
          dots: [
            { at: at(nMP, K * MP(nMP)), on: ["MP"], stage: 1 },
            { at: at(nAP, K * AP(nAP)), on: ["AP", "MP"], stage: 2 },
          ],
        },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "marginal product crosses average product at its highest point",
          a: MP(nAP),
          b: AP(nAP),
        },
        {
          what: "total product is at its highest where marginal product is zero",
          a: MP(nTP),
          b: 0,
        },
      ],
      captions: [L("dg_prod_0", nm), L("dg_prod_1", nm), L("dg_prod_2", nm), L("dg_prod_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the exchange rate and the current account
function currentAccount(L) {
  const CA = D0(),
    balance = vertical(45),
    eq = yAt(CA, 45),
    high = 70,
    q = xAt(CA, high);
  const nm = { E1: "E1", E2: "E*" };
  return done(
    L,
    "dg_kind_current_account",
    {
      x: L("dg_axis_current_account"),
      y: L("dg_axis_exchange_rate_plain"),
      curves: [
        { id: "CA", line: CA, label: sym("CA"), stage: 0 },
        { id: "Z", line: balance, label: T(L("dg_balance")), stage: 0 },
      ],
      dots: [
        { at: at(45, eq), on: ["CA", "Z"], stage: 0 },
        { at: at(q, high), on: ["CA"], stage: 1 },
      ],
      guides: [
        { at: at(45, eq), toY: T("E*"), stage: 0 },
        { at: at(q, high), toY: sym("E", 1), toX: T(L("dg_deficit")), stage: 1 },
      ],
      arrows: [{ from: at(q + 6, yAt(CA, q) + 1), to: at(45, eq + 7), stage: 2 }],
      facts: { p1: high, p2: eq },
      claims: { price: "down" },
      checks: [
        { what: "a rate above the balancing rate gives a deficit", a: q < 45 ? 1 : 0, b: 1 },
      ],
      captions: [L("dg_cab_0", nm), L("dg_cab_1", nm), L("dg_cab_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- external economies and diseconomies of scale
const EXTERNAL = {
  "firm.external_economies": [-16, "dg_ext_econ_1", "dg_ext_econ_2"],
  "firm.external_diseconomies": [18, "dg_ext_dis_1", "dg_ext_dis_2"],
};

function external(L, id) {
  const [dy, key1, key2] = EXTERNAL[id];
  const one = sample((q) => 36 + 0.018 * (q - 45) * (q - 45), 8, 84, 1),
    two = shift(one, 0, dy),
    q = 45,
    c1 = yAt(one, q),
    c2 = c1 + dy;
  const nm = { C1: "C1", C2: "C2", Q1: "Q1" };
  return done(
    L,
    "dg_kind_firm",
    {
      x: L("dg_axis_output"),
      y: L("dg_axis_average_cost"),
      curves: [
        { id: "L1", line: one, label: sym("LRAC", 1), stage: 0 },
        {
          id: "L2",
          line: two,
          label: sym("LRAC", 2),
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -dy },
        },
      ],
      dots: [
        { at: at(q, c1), on: ["L1"], stage: 0 },
        { at: at(q, c2), on: ["L2"], stage: 2 },
      ],
      guides: [
        { at: at(q, c1), toY: sym("C", 1), toX: sym("Q", 1), stage: 0 },
        { at: at(q, c2), toY: sym("C", 2), stage: 2 },
      ],
      facts: { p1: c1, p2: c2 },
      claims: { price: dy < 0 ? "down" : "up" },
      captions: [L("dg_ext_scale_0", nm), L(key1, nm), L(key2, nm)],
    },
    nm,
  );
}

export const THEORY_SCENARIOS = {
  "market.marginal_utility": marginalUtility,
  "labour.backward_bending_supply": backwardBending,
  "dev.poverty_cycle": povertyCycle,
  "market.engel_curves": engel,
  "firm.product_curves": product,
  "fx.exchange_rate_current_account": currentAccount,
  ...Object.fromEntries(Object.keys(EXTERNAL).map((id) => [id, (L) => external(L, id)])),
};
