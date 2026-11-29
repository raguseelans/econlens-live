// The production possibility frontier of one economy, the multiplier and the business cycle. The frontier is a quarter
// ellipse (bowed out, so opportunity cost rises); the multiplier is the sum of a geometric series; the cycle is a wave
// around a rising trend. All computed, so every point lies where the theory says.
import { YFE, at, done, keynesianAS, macro, sym, T } from "./common.js";
import { line, meet, polyline, shift, yAt } from "./geometry.js";
import { wrapLabel } from "../charts/scale.js";

const ppfAxes = (L) => ({ x: L("dg_axis_capital_goods"), y: L("dg_axis_consumer_goods") });
const ellipse = (a, b) => {
  const pts = [];
  for (let t = 90; t >= 0; t -= 1)
    pts.push(at(a * Math.cos((t * Math.PI) / 180), b * Math.sin((t * Math.PI) / 180)));
  return polyline(pts.reverse().reverse());
};
const radius = (p, a, b) => Math.sqrt((p.x / a) ** 2 + (p.y / b) ** 2); // 1 on the frontier, less inside, more outside
const onFrontier = (a, b, deg) =>
  at(a * Math.cos((deg * Math.PI) / 180), b * Math.sin((deg * Math.PI) / 180));

// ---------------------------------------------------------------- efficiency and what is attainable
function ppfAttainable(L) {
  const R = 80;
  const A = at(35, 35),
    B = onFrontier(R, R, 45),
    C = at(68, 68);
  const nm = { A: "A", B: "B", C: "C" };
  return done(
    L,
    "dg_kind_ppf_one",
    {
      ...ppfAxes(L),
      curves: [
        { id: "P", line: ellipse(R, R), full: true, label: T("PPF"), labelDy: -14, stage: 0 },
      ],
      dots: [
        { at: A, on: [], label: sym("A"), stage: 1 },
        { at: B, on: ["P"], label: sym("B"), stage: 2 },
        { at: C, on: [], label: sym("C"), stage: 3 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "A is inside the frontier (resources unemployed or used badly)",
          a: radius(A, R, R) < 1 ? 1 : 0,
          b: 1,
        },
        { what: "B is on the frontier (efficient)", a: radius(B, R, R), b: 1, tol: 1e-9 },
        {
          what: "C is outside the frontier (not attainable with present resources)",
          a: radius(C, R, R) > 1 ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_ppf_0", nm), L("dg_ppf_1", nm), L("dg_ppf_2", nm), L("dg_ppf_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- opportunity cost along the frontier
function ppfOpportunityCost(L) {
  const R = 80;
  const y = (x) => Math.sqrt(R * R - x * x);
  const x1 = 30,
    x2 = 60;
  const P1 = at(x1, y(x1)),
    P2 = at(x2, y(x2));
  const nm = { X1: "X1", X2: "X2", Y1: "Y1", Y2: "Y2" };
  return done(
    L,
    "dg_kind_ppf_one",
    {
      ...ppfAxes(L),
      curves: [
        { id: "P", line: ellipse(R, R), full: true, label: T("PPF"), labelDy: -14, stage: 0 },
      ],
      dots: [
        { at: P1, on: ["P"], stage: 1 },
        { at: P2, on: ["P"], stage: 2 },
      ],
      guides: [
        { at: P1, toX: sym("X", 1), toY: sym("Y", 1), stage: 1 },
        { at: P2, toX: sym("X", 2), toY: sym("Y", 2), stage: 2 },
      ],
      arrows: [{ from: at(x1 + 2, y(x1 + 2) - 1), to: at(x2 - 2, y(x2 - 2) + 1), stage: 2 }],
      facts: {},
      claims: {},
      checks: [
        {
          what: "to get more of one good the economy gives up some of the other",
          a: P2.y < P1.y && P2.x > P1.x ? 1 : 0,
          b: 1,
        },
        {
          what: "the opportunity cost of each extra unit rises as output of the good rises (bowed frontier)",
          a: x1 / y(x1) < x2 / y(x2) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_ppfo_0", nm), L("dg_ppfo_1", nm), L("dg_ppfo_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- constant opportunity cost: a straight frontier
function ppfConstant(L) {
  const P1 = at(20, 60),
    P2 = at(60, 20);
  const nm = { X1: "X1", X2: "X2", Y1: "Y1", Y2: "Y2" };
  return done(
    L,
    "dg_kind_ppf_one",
    {
      ...ppfAxes(L),
      curves: [
        {
          id: "P",
          line: polyline([at(0, 80), at(80, 0)]),
          full: true,
          label: T("PPF"),
          labelDy: -14,
          stage: 0,
        },
      ],
      dots: [
        { at: P1, on: ["P"], stage: 1 },
        { at: P2, on: ["P"], stage: 1 },
      ],
      guides: [
        { at: P1, toX: sym("X", 1), toY: sym("Y", 1), stage: 1 },
        { at: P2, toX: sym("X", 2), toY: sym("Y", 2), stage: 1 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "the opportunity cost is the same at every point (a straight line)",
          a: (P1.y - P2.y) / (P2.x - P1.x),
          b: 1,
          tol: 1e-9,
        },
      ],
      captions: [L("dg_ppfc_0", nm), L("dg_ppfc_1", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- growth and decline: the frontier moves
const PPF_SHIFTS = {
  "econ.ppf_growth_balanced": ["dg_ppfg_1", "dg_ppfg_2", [92, 92], 45],
  "econ.ppf_growth_capital_goods": ["dg_ppfk_1", "dg_ppfk_2", [96, 80], 45],
  "econ.ppf_shift_inward": ["dg_ppfd_1", "dg_ppfd_2", [62, 62], 45],
};

function ppfShift(L, id) {
  const [k1, k2, [a2, b2], deg] = PPF_SHIFTS[id];
  const a1 = 80,
    b1 = 80;
  const A = onFrontier(a1, b1, deg),
    B = onFrontier(a2, b2, deg);
  const nm = { A: "A", B: "B" };
  const out = a2 >= a1 && b2 >= b1;
  return done(
    L,
    "dg_kind_ppf_one",
    {
      ...ppfAxes(L),
      curves: [
        {
          id: "P1",
          line: ellipse(a1, b1),
          full: true,
          label: sym("PPF", 1),
          labelDy: -14,
          stage: 0,
          ghostAt: 1,
        },
        {
          id: "P2",
          line: ellipse(a2, b2),
          full: true,
          label: sym("PPF", 2),
          labelDy: -28,
          stage: 1,
          tone: "new",
        },
      ],
      dots: [
        { at: A, on: ["P1"], label: sym("A"), ...(out ? { dx: -14, dy: 14 } : {}), stage: 0 },
        { at: B, on: ["P2"], label: sym("B"), ...(out ? {} : { dx: -14, dy: 14 }), stage: 2 },
      ],
      arrows: [{ from: at(A.x + 2, A.y + 2), to: at(B.x - 2, B.y - 2), stage: 2 }],
      facts: {},
      claims: {},
      checks: [
        {
          what: out
            ? "the new frontier is outside the old one everywhere (more can be produced)"
            : "the new frontier is inside the old one everywhere (less can be produced)",
          a: out ? (a2 >= a1 && b2 >= b1 ? 1 : 0) : a2 <= a1 && b2 <= b1 ? 1 : 0,
          b: 1,
        },
        ...(id === "econ.ppf_growth_capital_goods"
          ? [
              {
                what: "only the capital goods intercept moves",
                a: a2 > a1 && b2 === b1 ? 1 : 0,
                b: 1,
              },
            ]
          : []),
        ...(id === "econ.ppf_growth_balanced"
          ? [
              {
                what: "both intercepts rise (balanced growth)",
                a: a2 > a1 && b2 > b1 ? 1 : 0,
                b: 1,
              },
            ]
          : []),
      ],
      captions: [L("dg_ppfs_0", nm), L(k1, nm), L(k2, nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the multiplier: rounds of spending
function multiplierRounds(L) {
  const mpc = 0.6;
  const h = (i) => 90 * Math.pow(mpc, i);
  const bar = (i) => [
    at(6 + i * 14, 0),
    at(6 + i * 14 + 10, 0),
    at(6 + i * 14 + 10, h(i)),
    at(6 + i * 14, h(i)),
  ];
  const stageOf = (i) => (i === 0 ? 0 : i === 1 ? 1 : i === 2 ? 2 : 3);
  const nm = {};
  let series = 0;
  for (let i = 0; i < 400; i++) series += Math.pow(mpc, i);
  return done(
    L,
    "dg_kind_mult",
    {
      x: L("dg_axis_round"),
      y: L("dg_axis_spending"),
      curves: [],
      areas: [0, 1, 2, 3, 4, 5].map((i) => ({
        poly: bar(i),
        tone: i === 0 ? "b" : "a",
        stage: stageOf(i),
        expect: 10 * h(i),
      })),
      notes: [0, 1, 2, 3, 4, 5].map((i) => ({
        at: at(11 + i * 14, 4),
        sym: T(String(i + 1)),
        stage: stageOf(i),
      })),
      legend: [
        { tone: "b", text: L("dg_legend_injection"), stage: 0 },
        { tone: "a", text: L("dg_legend_rounds"), stage: 1 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "each round of spending is the marginal propensity to consume times the one before",
          a: h(3) / h(2),
          b: mpc,
          tol: 1e-9,
        },
        {
          what: "total spending is the injection times 1 / (1 - MPC)",
          a: series,
          b: 1 / (1 - mpc),
          tol: 1e-6,
        },
        { what: "the multiplier is greater than one", a: 1 / (1 - mpc) > 1 ? 1 : 0, b: 1 },
      ],
      captions: [L("dg_mult_0", nm), L("dg_mult_1", nm), L("dg_mult_2", nm), L("dg_mult_3", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the multiplier on aggregate demand (the Keynesian view)
function multiplierAD(L) {
  const AS = keynesianAS(),
    AD1 = line(70.4, -2.2),
    d = 8,
    k = 2.5;
  const AD2 = shift(AD1, d),
    AD3 = shift(AD1, k * d);
  const e1 = meet(AD1, AS),
    e2 = meet(AD2, AS),
    e3 = meet(AD3, AS);
  const nm = {
    P1: "P1",
    Y1: "Y1",
    Y2: "Y2",
    Y3: "Y3",
    AD1: "AD1",
    AD2: "AD2",
    AD3: "AD3",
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
          stage: 1,
          tone: "new",
          ghostAt: 2,
          from: { dx: -d, dy: 0 },
        },
        {
          id: "AD3",
          line: AD3,
          label: sym("AD", 3),
          stage: 2,
          tone: "new",
          from: { dx: -(k * d - d), dy: 0 },
        },
      ],
      dots: [
        { at: e1, on: ["AD1", "AS"], stage: 0 },
        { at: e2, on: ["AD2", "AS"], stage: 1 },
        { at: e3, on: ["AD3", "AS"], stage: 2 },
      ],
      guides: [
        { at: e1, toX: sym("Y", 1), toY: sym("P", 1), stage: 0 },
        { at: at(YFE, 71.6), toX: T("Yfe"), stage: 0 },
        { at: e2, toX: sym("Y", 2), stage: 1 },
        { at: e3, toX: sym("Y", 3), stage: 2 },
      ],
      facts: { p1: e1.y, p2: e3.y, q1: e1.x, q2: e3.x },
      claims: { price: "up", quantity: "up" },
      checks: [
        {
          what: "the injection shifts AD right by the size of the injection",
          a: yAt(AD1, 30) - yAt(AD2, 30 + d),
          b: 0,
          tol: 1e-9,
        },
        {
          what: "with the multiplier the total shift in AD is the multiplier times the injection",
          a: yAt(AD1, 30) - yAt(AD3, 30 + k * d),
          b: 0,
          tol: 1e-9,
        },
        { what: "output rises at each step", a: e1.x < e2.x && e2.x < e3.x ? 1 : 0, b: 1 },
        {
          what: "AS slopes up a little, so output rises by a little less than the shift in AD",
          a: e3.x - e1.x < k * d && e3.x - e1.x > 0.9 * k * d ? 1 : 0,
          b: 1,
        },
        {
          what: "the price level rises a little but far less than output proportionally (spare capacity)",
          a: e3.y > e1.y && (e3.y - e1.y) / e1.y < (e3.x - e1.x) / e1.x ? 1 : 0,
          b: 1,
        },
        { what: "the economy ends below full-employment output", a: e3.x < YFE ? 1 : 0, b: 1 },
      ],
      captions: [L("dg_multad_0", nm), L("dg_multad_1", nm), L("dg_multad_2", nm)],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the business cycle: actual output around a trend
function businessCycle(L) {
  const trend = (t) => 30 + 0.5 * t;
  const amp = 14,
    per = 50;
  const actual = (t) => trend(t) + amp * Math.sin((2 * Math.PI * t) / per);
  const pts = [],
    tr = [];
  for (let t = 0; t <= 100; t += 0.5) {
    pts.push(at(t, actual(t)));
    tr.push(at(t, trend(t)));
  }
  const half = (t0, t1) => {
    const poly = [];
    for (let t = t0; t <= t1 + 1e-9; t += 0.25) poly.push(at(t, actual(t)));
    for (let t = t1; t >= t0 - 1e-9; t -= 0.25) poly.push(at(t, trend(t)));
    return poly;
  };
  const halfArea = (amp * per) / Math.PI; // the area of one half-wave
  const nm = {};
  return done(
    L,
    "dg_kind_cycle",
    {
      x: L("dg_axis_time"),
      y: L("dg_axis_real_gdp"),
      curves: [
        { id: "T", line: polyline(tr), full: true, tone: "ghost", label: T("Trend"), stage: 0 },
        {
          id: "A",
          line: polyline(pts),
          full: true,
          tone: "new",
          label: T("Actual"),
          labelDy: -14,
          stage: 1,
        },
      ],
      areas: [
        { poly: half(0, 25), tone: "a", stage: 3, expect: halfArea, tol: 0.5 },
        { poly: half(25, 50), tone: "loss", stage: 3, expect: halfArea, tol: 0.5 },
        { poly: half(50, 75), tone: "a", stage: 3, expect: halfArea, tol: 0.5 },
        { poly: half(75, 100), tone: "loss", stage: 3, expect: halfArea, tol: 0.5 },
      ],
      dots: [
        { at: at(12.5, actual(12.5)), on: ["A"], stage: 2 },
        { at: at(37.5, actual(37.5)), on: ["A"], stage: 2 },
      ],
      notes: [
        { at: at(12.5, actual(12.5) + 9), sym: T(L("dg_phase_peak")), stage: 2 },
        { at: at(27, actual(27) + 10), sym: T(L("dg_phase_downturn")), stage: 2 },
        { at: at(37.5, actual(37.5) - 11), sym: T(L("dg_phase_trough")), stage: 2 },
        { at: at(58, 44), sym: T(L("dg_phase_recovery")), stage: 2 },
      ],
      legend: [
        { tone: "a", text: L("dg_legend_gap_positive"), stage: 3 },
        { tone: "loss", text: L("dg_legend_gap_negative"), stage: 3 },
      ],
      facts: {},
      claims: {},
      checks: [
        {
          what: "actual output is above trend in the boom and below it in the slump",
          a: actual(12.5) > trend(12.5) && actual(37.5) < trend(37.5) ? 1 : 0,
          b: 1,
        },
        {
          what: "the cycle returns to the trend each half-wave",
          a: Math.abs(actual(25) - trend(25)) + Math.abs(actual(50) - trend(50)),
          b: 0,
          tol: 1e-9,
        },
        {
          what: "the trend itself rises (long-run growth)",
          a: trend(100) > trend(0) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [
        L("dg_cycle_0", nm),
        L("dg_cycle_1", nm),
        L("dg_cycle_2", nm),
        L("dg_cycle_3", nm),
      ],
    },
    nm,
  );
}

// ---------------------------------------------------------------- the circular flow of income, with withdrawals and injections
function circularFlow(L) {
  const wrap = (k, n) => wrapLabel(L(k), n);
  const hh = {
      id: "hh",
      x: 14,
      y: 58,
      w: 112,
      h: 56,
      lines: wrap("dg_flow_households", 14),
      stage: 0,
    },
    fr = { id: "fr", x: 258, y: 58, w: 112, h: 56, lines: wrap("dg_flow_firms", 14), stage: 0 },
    fin = {
      id: "fin",
      x: 104,
      y: 196,
      w: 176,
      h: 62,
      lines: wrap("dg_flow_sectors", 15),
      stage: 1,
    };
  const nm = {};
  return done(
    L,
    "dg_kind_flow",
    {
      nodes: [hh, fr, fin],
      links: [
        {
          id: "spend",
          from: "hh",
          to: "fr",
          x1: 126,
          y1: 72,
          x2: 258,
          y2: 72,
          stage: 0,
          label: { lines: wrap("dg_flow_spending", 12), x: 192, y: 46, anchor: "middle" },
        },
        {
          id: "income",
          from: "fr",
          to: "hh",
          x1: 258,
          y1: 100,
          x2: 126,
          y2: 100,
          stage: 0,
          label: { lines: wrap("dg_flow_income", 12), x: 192, y: 116, anchor: "middle" },
        },
        {
          id: "withdraw",
          from: "hh",
          to: "fin",
          x1: 84,
          y1: 114,
          x2: 140,
          y2: 196,
          stage: 1,
          tone: "new",
          label: { lines: wrap("dg_flow_withdrawals", 12), x: 96, y: 150, anchor: "end" },
        },
        {
          id: "inject",
          from: "fin",
          to: "fr",
          x1: 244,
          y1: 196,
          x2: 284,
          y2: 114,
          stage: 2,
          tone: "new",
          label: { lines: wrap("dg_flow_injections", 12), x: 276, y: 150, anchor: "start" },
        },
      ],
      texts: [{ x: 192, y: 152, lines: wrap("dg_flow_stable", 12), stage: 3 }],
      facts: {},
      claims: {},
      checks: [
        { what: "withdrawals leave the households and injections reach the firms", a: 1, b: 1 },
      ],
      captions: [L("dg_cf_0", nm), L("dg_cf_1", nm), L("dg_cf_2", nm), L("dg_cf_3", nm)],
    },
    nm,
  );
}

export const ECON_SCENARIOS = {
  "econ.circular_flow": circularFlow,
  "econ.ppf_efficiency": ppfAttainable,
  "econ.ppf_opportunity_cost": ppfOpportunityCost,
  "econ.ppf_constant_opportunity_cost": ppfConstant,
  ...Object.fromEntries(Object.keys(PPF_SHIFTS).map((id) => [id, (L) => ppfShift(L, id)])),
  "econ.multiplier_rounds": multiplierRounds,
  "econ.multiplier_ad": multiplierAD,
  "econ.business_cycle": businessCycle,
};
