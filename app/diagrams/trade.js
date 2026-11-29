// Diagrams about trade and the exchange rate: a quota, comparative advantage, the currency market (floating and pegged),
// the J-curve, a buffer stock, a subsidy to domestic producers and a customs union. As everywhere, each is computed from
// small models so the areas and the directions of change are right by construction.
import { D0, S0, at, done, market, plain, sym, T, words } from "./common.js";
import { line, meet, polyline, shift, xAt, yAt } from "./geometry.js";

const fxAxes = (L) => ({ x: L("dg_axis_qty_pounds"), y: L("dg_axis_exchange_rate") });
const ppfAxes = (L) => ({ x: L("dg_axis_good_x"), y: L("dg_axis_good_y") });
const timeAxes = (L) => ({ x: L("dg_axis_time"), y: L("dg_axis_trade_balance") });

// ---------------------------------------------------------------- an import quota (a small country taking the world price)
function quota(L) {
  const D = D0(),
    S = S0(),
    pw = 26,
    M = 26;
  const q1 = xAt(S, pw),
    q4 = xAt(D, pw);
  // domestic price where the gap between demand and supply equals the quota: (95 - P) - (P - 12)/0.8 = M
  const pq = (95 + 12 / 0.8 - M) / (1 + 1 / 0.8);
  const q2 = xAt(S, pq),
    q3 = xAt(D, pq);
  // supply with the quota: domestic supply to the world price, then the quota's worth at the world price, then
  // domestic supply plus the quota
  const pts = [at(q1, pw), at(q1 + M, pw)];
  for (let p = pw + 1; p <= 98; p += 1) pts.push(at(xAt(S, p) + M, p));
  const Sq = polyline(pts);
  const dp = pq - pw;
  const nm = { Pw: "Pw", Pq: "Pq", Q1: "Q1", Q2: "Q2", Q3: "Q3", Q4: "Q4" };
  const producers = ((q1 + q2) / 2) * dp,
    rent = M * dp,
    tri1 = 0.5 * (q2 - q1) * dp,
    tri2 = 0.5 * (q4 - q3) * dp;
  return done(
    L,
    "dg_kind_tariff",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "W", line: line(pw, 0), label: sym("Pw"), stage: 0 },
        { id: "Q", line: Sq, label: T("S+quota"), stage: 1, tone: "new" },
      ],
      areas: [
        {
          poly: [at(0, pw), at(q1, pw), at(q2, pq), at(0, pq)],
          tone: "a",
          stage: 3,
          expect: producers,
        },
        {
          poly: [at(q2, pw), at(q3, pw), at(q3, pq), at(q2, pq)],
          tone: "b",
          stage: 3,
          expect: rent,
        },
        { poly: [at(q1, pw), at(q2, pq), at(q2, pw)], tone: "loss", stage: 3, expect: tri1 },
        { poly: [at(q3, pw), at(q4, pw), at(q3, pq)], tone: "loss", stage: 3, expect: tri2 },
      ],
      dots: [
        { at: at(q1, pw), on: ["S", "W"], stage: 0 },
        { at: at(q4, pw), on: ["D", "W"], stage: 0 },
        { at: at(q3, pq), on: ["D", "Q"], stage: 2 },
        { at: at(q2, pq), on: ["S"], stage: 2 },
      ],
      guides: [
        { at: at(q1, pw), toX: sym("Q", 1), toY: T("Pw"), stage: 0 },
        { at: at(q4, pw), toX: sym("Q", 4), stage: 0 },
        { at: at(q3, pq), toX: sym("Q", 3), toY: T("Pq"), stage: 2 },
        { at: at(q2, pq), toX: sym("Q", 2), stage: 2 },
      ],
      arrows: [
        { from: at(q1, pw - 5), to: at(q4, pw - 5), double: true, stage: 0 },
        { from: at(q2, pq + 5), to: at(q3, pq + 5), double: true, stage: 2 },
      ],
      legend: [
        { tone: "a", text: L("dg_legend_domestic_producers"), stage: 3 },
        { tone: "b", text: L("dg_legend_quota_rent"), stage: 3 },
        { tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 },
      ],
      facts: { p1: pw, p2: pq, q1: q4 - q1, q2: q3 - q2 },
      claims: { price: "up", quantity: "down" },
      checks: [
        { what: "imports under the quota equal the quota", a: q3 - q2, b: M, tol: 1e-6 },
        { what: "the quota is below free-trade imports (it binds)", a: M < q4 - q1 ? 1 : 0, b: 1 },
        {
          what: "the consumers' loss is the producers' gain, the quota rent and the two triangles",
          a: ((q3 + q4) / 2) * dp,
          b: producers + rent + tri1 + tri2,
        },
        { what: "the quota rent is the quota times the price rise", a: rent, b: M * dp },
      ],
      captions: [
        L("dg_quota_0", nm),
        L("dg_quota_1", nm),
        L("dg_quota_2", nm),
        L("dg_quota_3", nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- comparative advantage: two production possibility frontiers
function comparativeAdvantage(L) {
  const A = { x: 80, y: 40 },
    B = { x: 30, y: 30 };
  const oppA = A.y / A.x, // good Y given up per unit of good X
    oppB = B.y / B.x;
  const terms = 0.75; // a unit of X buys this much Y in trade
  const nm = { A: "PPFA", B: "PPFB" };
  return done(
    L,
    "dg_kind_ppf",
    {
      ...ppfAxes(L),
      curves: [
        {
          id: "A",
          line: polyline([at(0, A.y), at(A.x, 0)]),
          label: sym("PPF", "A"),
          labelDy: -12,
          full: true,
          stage: 0,
        },
        {
          id: "B",
          line: polyline([at(0, B.y), at(B.x, 0)]),
          label: sym("PPF", "B"),
          labelDy: -12,
          full: true,
          stage: 0,
        },
        {
          id: "TA",
          line: polyline([at(0, terms * A.x), at(A.x, 0)]),
          tone: "ghost",
          full: true,
          stage: 2,
        },
        {
          id: "TB",
          line: polyline([at(0, B.y), at(B.y / terms, 0)]),
          tone: "ghost",
          full: true,
          stage: 2,
        },
      ],
      dots: [
        { at: at(A.x, 0), on: ["A"], stage: 1 },
        { at: at(0, B.y), on: ["B"], stage: 1 },
      ],
      guides: [
        { at: at(A.x, 0), toX: sym("X", "A"), stage: 1 },
        { at: at(0, B.y), toY: sym("Y", "B"), stage: 1 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "country A gives up less Y for each X than country B (comparative advantage in X)",
          a: oppA < oppB ? 1 : 0,
          b: 1,
        },
        {
          what: "country B gives up less X for each Y than country A (comparative advantage in Y)",
          a: 1 / oppB < 1 / oppA ? 1 : 0,
          b: 1,
        },
        {
          what: "country A has an absolute advantage in both goods",
          a: A.x > B.x && A.y > B.y ? 1 : 0,
          b: 1,
        },
        {
          what: "the terms of trade lie between the two opportunity costs",
          a: oppA < terms && terms < oppB ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_ca_0", nm), L("dg_ca_1", nm), L("dg_ca_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the currency market: a shift in demand for or supply of pounds
const FX_SHIFTS = {
  "fx.appreciation_demand_up": ["D", 1, "dg_fx_d_right", "up", "up"],
  "fx.depreciation_demand_down": ["D", -1, "dg_fx_d_left", "down", "down"],
  "fx.depreciation_supply_up": ["S", 1, "dg_fx_s_right", "down", "up"],
  "fx.appreciation_supply_down": ["S", -1, "dg_fx_s_left", "up", "down"],
};

function fxShift(L, id) {
  const [mover, dir, key, wantP, wantQ] = FX_SHIFTS[id];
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
  const lvl = mover === "D" ? 62 : 64;
  const nm = {
    A: plain(mover, "£1"),
    B: plain(fixed, "£1"),
    C1: plain(mover, "£1"),
    C2: plain(mover, "£2"),
    P1: "E1",
    P2: "E2",
    Q1: "Q1",
    Q2: "Q2",
    ...words(L, wantP, wantQ),
    ad: L(wantP === "up" ? "dg_appreciation" : "dg_depreciation"),
  };
  return done(
    L,
    "dg_kind_fx",
    {
      ...fxAxes(L),
      curves: [
        { id: mover + "1", line: old, label: sym(mover, "£1"), stage: 0, ghostAt: 1 },
        { id: fixed, line: mover === "D" ? S1 : D1, label: sym(fixed, "£1"), stage: 0 },
        {
          id: mover + "2",
          line: nw,
          label: sym(mover, "£2"),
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
        { at: e1, toX: sym("Q", 1), toY: sym("E", 1), stage: 0 },
        { at: e2, toX: sym("Q", 2), toY: sym("E", 2), stage: 2 },
      ],
      arrows: [{ from: at(xAt(old, lvl), lvl), to: at(xAt(nw, lvl), lvl), stage: 1 }],
      facts: { p1: e1.y, p2: e2.y, q1: e1.x, q2: e2.x },
      claims: { price: wantP, quantity: wantQ },
      captions: [L("dg_start_fx", nm), L(key, nm), L("dg_result_fx", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a pegged exchange rate: the central bank must fill the gap
const PEGS = {
  "fx.peg_above_equilibrium": ["above", 66],
  "fx.peg_below_equilibrium": ["below", 32],
};

function peg(L, id) {
  const [kind, pc] = PEGS[id];
  const D = D0(),
    S = S0(),
    e = meet(D, S);
  const qd = xAt(D, pc),
    qs = xAt(S, pc);
  const nm = { P1: "E1", Pc: "Epeg", Qs: "Qs", Qd: "Qd" };
  const k1 = kind === "above" ? "dg_peg_above_1" : "dg_peg_below_1",
    k2 = kind === "above" ? "dg_peg_above_2" : "dg_peg_below_2";
  return done(
    L,
    "dg_kind_fx",
    {
      ...fxAxes(L),
      curves: [
        { id: "D", line: D, label: sym("D", "£"), stage: 0 },
        { id: "S", line: S, label: sym("S", "£"), stage: 0 },
        { id: "C", line: line(pc, 0), tone: "new", stage: 1, from: { dx: 0, dy: e.y - pc } },
      ],
      dots: [
        { at: e, on: ["D", "S"], stage: 0 },
        { at: at(qs, pc), on: ["S", "C"], stage: 2 },
        { at: at(qd, pc), on: ["D", "C"], stage: 2 },
      ],
      guides: [
        { at: e, toX: sym("Q", 1), toY: sym("E", 1), stage: 0 },
        { at: at(qs, pc), toX: sym("Q", "s"), toY: T("Epeg"), stage: 2 },
        { at: at(qd, pc), toX: sym("Q", "d"), stage: 2 },
      ],
      arrows: [
        { from: at(Math.min(qs, qd), pc), to: at(Math.max(qs, qd), pc), double: true, stage: 2 },
      ],
      notes: [
        {
          at: at((qs + qd) / 2, kind === "above" ? pc + 5 : pc - 8),
          sym: T(L(kind === "above" ? "dg_excess_supply" : "dg_excess_demand")),
          stage: 2,
        },
      ],
      facts: { p1: e.y, p2: pc, q1: e.x, q2: Math.min(qs, qd) },
      claims: { price: kind === "above" ? "up" : "down", quantity: "down" },
      checks: [
        {
          what: "a peg above equilibrium leaves excess supply of pounds, below leaves excess demand",
          a: kind === "above" ? (qs > qd ? 1 : 0) : qd > qs ? 1 : 0,
          b: 1,
        },
        {
          what: "the peg differs from the equilibrium rate",
          a: Math.abs(pc - e.y) > 5 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_start_fx", { ...nm, A: "D£", B: "S£", Q1: "Q1" }), L(k1, nm), L(k2, nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the J-curve: the trade balance after a depreciation
function jCurve(L) {
  const b0 = 50;
  const f = (t) => b0 - 28 * (t / 12) * Math.exp(1 - t / 12) + 36 * (1 - Math.exp(-t / 30));
  const pts = [];
  for (let t = 0; t <= 100; t += 1) pts.push(at(t, f(t)));
  let tmin = 0;
  for (const p of pts) if (p.y < pts[tmin].y) tmin = p.x;
  let tcross = tmin;
  while (f(tcross) < b0) tcross += 0.01;
  const nm = { B1: "B1", B2: "B2", T1: "T1" };
  return done(
    L,
    "dg_kind_jcurve",
    {
      ...timeAxes(L),
      curves: [
        { id: "B", line: line(b0, 0), tone: "ghost", stage: 0 },
        { id: "J", line: polyline(pts), full: true, tone: "new", stage: 1 },
      ],
      dots: [
        { at: at(tmin, f(tmin)), on: ["J"], stage: 1 },
        { at: at(tcross, b0), on: ["J", "B"], stage: 2 },
      ],
      guides: [
        { at: at(0, b0), toY: sym("B", 1), stage: 0 },
        { at: at(tmin, f(tmin)), toY: sym("B", 2), stage: 1 },
        { at: at(tcross, b0), toX: sym("T", 1), stage: 2 },
      ],
      facts: {},
      claims: {},
      checks: [
        { what: "the balance starts at its original level", a: f(0), b: b0, tol: 1e-9 },
        { what: "the balance first falls below its original level", a: f(tmin) < b0 ? 1 : 0, b: 1 },
        { what: "it then rises back through the original level", a: tcross > tmin ? 1 : 0, b: 1 },
        { what: "it ends above the original level", a: f(100) > b0 ? 1 : 0, b: 1 },
      ],
      captions: [L("dg_j_0", nm), L("dg_j_1", nm), L("dg_j_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a buffer stock scheme: a price floor and ceiling around the equilibrium
const BUFFERS = {
  "trade.buffer_stock_surplus": ["surplus", 50],
  "trade.buffer_stock_shortage": ["shortage", -50],
};

function bufferStock(L, id) {
  const [kind, dx] = BUFFERS[id];
  const D = D0(),
    S1 = S0(),
    S2 = shift(S1, dx);
  const e1 = meet(D, S1),
    e2 = meet(D, S2);
  const gap = 9;
  const floor = e1.y - gap,
    ceil = e1.y + gap;
  const pc = kind === "surplus" ? floor : ceil;
  const qd = xAt(D, pc),
    qs = xAt(S2, pc);
  const nm = { P1: "P1", Pmin: "Pmin", Pmax: "Pmax", Qd: "Qd", Qs: "Qs", S1: "S1", S2: "S2" };
  const kA = kind === "surplus" ? "dg_buffer_surplus_1" : "dg_buffer_shortage_1",
    kB = kind === "surplus" ? "dg_buffer_surplus_2" : "dg_buffer_shortage_2";
  return done(
    L,
    "dg_kind_market",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S1", line: S1, label: sym("S", 1), stage: 0, ghostAt: 1 },
        { id: "F", line: line(floor, 0), tone: "ghost", stage: 0 },
        { id: "C", line: line(ceil, 0), tone: "ghost", stage: 0 },
        { id: "S2", line: S2, label: sym("S", 2), stage: 1, tone: "new", from: { dx: -dx, dy: 0 } },
      ],
      dots: [
        { at: e1, on: ["D", "S1"], stage: 0 },
        { at: at(qd, pc), on: ["D", kind === "surplus" ? "F" : "C"], stage: 2 },
        { at: at(qs, pc), on: ["S2", kind === "surplus" ? "F" : "C"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Q", 1), toY: sym("P", 1), stage: 0 },
        { at: at(e1.x, floor), toY: T("Pmin"), stage: 0 },
        { at: at(e1.x, ceil), toY: T("Pmax"), stage: 0 },
        { at: at(qd, pc), toX: sym("Q", "d"), stage: 2 },
        { at: at(qs, pc), toX: sym("Q", "s"), stage: 2 },
      ],
      arrows: [
        { from: at(Math.min(qd, qs), pc), to: at(Math.max(qd, qs), pc), double: true, stage: 2 },
      ],
      notes: [
        {
          at: at((qd + qs) / 2, kind === "surplus" ? pc + 5 : pc - 8),
          sym: T(L(kind === "surplus" ? "dg_buffer_buys" : "dg_buffer_sells")),
          stage: 2,
        },
      ],
      facts: { p1: e1.y, p2: pc, q1: e1.x, q2: qd }, // what consumers buy at the controlled price
      claims: {
        price: kind === "surplus" ? "down" : "up",
        quantity: kind === "surplus" ? "up" : "down",
      },
      checks: [
        {
          what: "without the scheme the price would break through the floor (a bumper harvest) or the ceiling (a poor harvest)",
          a: kind === "surplus" ? (e2.y < floor ? 1 : 0) : e2.y > ceil ? 1 : 0,
          b: 1,
        },
        {
          what: "the authority buys the excess supply at the floor, or sells stock at the ceiling",
          a: kind === "surplus" ? (qs > qd ? 1 : 0) : qd > qs ? 1 : 0,
          b: 1,
        },
        {
          what: "the floor is below and the ceiling above the original equilibrium price",
          a: floor < e1.y && e1.y < ceil ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_buffer_0", nm), L(kA, nm), L(kB, nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a subsidy to domestic producers who compete with imports
function importSubsidy(L) {
  const D = D0(),
    S1 = S0(),
    pw = 30,
    s = 14;
  const S2 = shift(S1, 0, -s);
  const q1 = xAt(S1, pw),
    q2 = xAt(S2, pw),
    q3 = xAt(D, pw);
  const nm = { Pw: "Pw", S1: "S1", S2: "S2", Q1: "Q1", Q2: "Q2", Q3: "Q3" };
  const gain = ((q1 + q2) / 2) * s,
    loss = 0.5 * s * (q2 - q1);
  return done(
    L,
    "dg_kind_tariff",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S1", line: S1, label: sym("S", 1), stage: 0 },
        { id: "W", line: line(pw, 0), label: sym("Pw"), stage: 0 },
        { id: "S2", line: S2, label: sym("S", 2), stage: 1, tone: "new", from: { dx: 0, dy: s } },
      ],
      areas: [
        {
          poly: [at(0, pw), at(q1, pw), at(q2, pw + s), at(0, pw + s)],
          tone: "a",
          stage: 3,
          expect: gain,
        },
        { poly: [at(q1, pw), at(q2, pw + s), at(q2, pw)], tone: "loss", stage: 3, expect: loss },
      ],
      dots: [
        { at: at(q1, pw), on: ["S1", "W"], stage: 0 },
        { at: at(q3, pw), on: ["D", "W"], stage: 0 },
        { at: at(q2, pw), on: ["S2", "W"], stage: 2 },
      ],
      guides: [
        { at: at(q1, pw), toX: sym("Q", 1), toY: T("Pw"), stage: 0 },
        { at: at(q3, pw), toX: sym("Q", 3), stage: 0 },
        { at: at(q2, pw), toX: sym("Q", 2), stage: 2 },
      ],
      arrows: [
        { from: at(q1, pw - 5), to: at(q3, pw - 5), double: true, stage: 0 },
        { from: at(q2, pw - 11), to: at(q3, pw - 11), double: true, stage: 2 },
      ],
      legend: [
        { tone: "a", text: L("dg_legend_domestic_producers_subsidy"), stage: 3 },
        { tone: "loss", text: L("dg_legend_welfare_loss"), stage: 3 },
      ],
      facts: { p1: pw, p2: pw, q1: q3 - q1, q2: q3 - q2 },
      claims: { price: "same", quantity: "down" },
      checks: [
        { what: "the domestic price stays at the world price", a: yAt(S2, q2), b: pw, tol: 1e-6 },
        { what: "imports fall as domestic output rises", a: q3 - q2 < q3 - q1 ? 1 : 0, b: 1 },
        {
          what: "the subsidy cost is the producers' gain plus the welfare loss",
          a: s * q2,
          b: gain + loss,
        },
      ],
      captions: [L("dg_isub_0", nm), L("dg_isub_1", nm), L("dg_isub_2", nm), L("dg_isub_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- a customs union: trade creation and trade diversion
function customsUnion(L) {
  const D = D0(),
    S = S0(),
    pw = 26,
    t = 14,
    pt = pw + t,
    pp = 32; // the partner's price, between the world price and the world price with the tariff
  const s40 = xAt(S, pt),
    d40 = xAt(D, pt),
    s34 = xAt(S, pp),
    d34 = xAt(D, pp);
  const nm = { Pw: "Pw", Pt: "Pw+t", Pp: "Pp", Q1: "Q1", Q2: "Q2", Q3: "Q3", Q4: "Q4" };
  const prod = 0.5 * (s40 - s34) * (pt - pp),
    cons = 0.5 * (d34 - d40) * (pt - pp),
    diversion = (d40 - s40) * (pp - pw);
  return done(
    L,
    "dg_kind_tariff",
    {
      ...market(L),
      curves: [
        { id: "D", line: D, label: sym("D"), stage: 0 },
        { id: "S", line: S, label: sym("S"), stage: 0 },
        { id: "W", line: line(pw, 0), label: sym("Pw"), stage: 0 },
        { id: "T", line: line(pt, 0), label: T("Pw+t"), stage: 0 },
        { id: "P", line: line(pp, 0), label: sym("Pp"), tone: "new", stage: 1 },
      ],
      areas: [
        { poly: [at(s34, pp), at(s40, pt), at(s40, pp)], tone: "b", stage: 3, expect: prod },
        { poly: [at(d40, pt), at(d34, pp), at(d40, pp)], tone: "b", stage: 3, expect: cons },
        {
          poly: [at(s40, pw), at(d40, pw), at(d40, pp), at(s40, pp)],
          tone: "loss",
          stage: 3,
          expect: diversion,
        },
      ],
      dots: [
        { at: at(s40, pt), on: ["S", "T"], stage: 0 },
        { at: at(d40, pt), on: ["D", "T"], stage: 0 },
        { at: at(s34, pp), on: ["S", "P"], stage: 2 },
        { at: at(d34, pp), on: ["D", "P"], stage: 2 },
      ],
      guides: [
        { at: at(s40, pt), toX: sym("Q", 2), toY: T("Pw+t"), stage: 0 },
        { at: at(d40, pt), toX: sym("Q", 3), stage: 0 },
        { at: at(s34, pp), toX: sym("Q", 1), toY: T("Pp"), stage: 2 },
        { at: at(d34, pp), toX: sym("Q", 4), stage: 2 },
      ],
      legend: [
        { tone: "b", text: L("dg_legend_trade_creation"), stage: 3 },
        { tone: "loss", text: L("dg_legend_trade_diversion"), stage: 3 },
      ],
      facts: { p1: pt, p2: pp, q1: d40 - s40, q2: d34 - s34 },
      claims: { price: "down", quantity: "up" },
      checks: [
        {
          what: "the partner's price is between the world price and the world price with the tariff",
          a: pw < pp && pp < pt ? 1 : 0,
          b: 1,
        },
        {
          what: "imports rise once the partner's goods enter without the tariff",
          a: d34 - s34 > d40 - s40 ? 1 : 0,
          b: 1,
        },
        {
          what: "trade diversion is the old imports times the extra cost of the partner's goods",
          a: diversion,
          b: (d40 - s40) * (pp - pw),
        },
      ],
      captions: [L("dg_cu_0", nm), L("dg_cu_1", nm), L("dg_cu_2", nm), L("dg_cu_3", nm)],
    },
    nm,
  );
}

export const TRADE_SCENARIOS = {
  "trade.quota": quota,
  "trade.comparative_advantage": comparativeAdvantage,
  ...Object.fromEntries(Object.keys(FX_SHIFTS).map((id) => [id, (L) => fxShift(L, id)])),
  ...Object.fromEntries(Object.keys(PEGS).map((id) => [id, (L) => peg(L, id)])),
  "trade.j_curve": jCurve,
  ...Object.fromEntries(Object.keys(BUFFERS).map((id) => [id, (L) => bufferStock(L, id)])),
  "trade.subsidy_domestic_producers": importSubsidy,
  "trade.customs_union": customsUnion,
};
