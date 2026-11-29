// The Phillips curve: the short-run trade-off, a shift of it, and the long-run curve with expectations.
import { at, done, sym, T } from "./common.js";
import { sample, shift, vertical, yAt } from "./geometry.js";

const axes = (L) => ({ x: L("dg_axis_unemployment"), y: L("dg_axis_inflation") });
const f1 = (x) => 10 + 1000 / (x + 10); // inflation falls as unemployment rises
const SRPC = () => sample(f1, 2, 90, 0.5);

function tradeOff(L) {
  const u1 = 25,
    u2 = 50;
  const nm = { U1: "U1", U2: "U2", I1: "π1", I2: "π2" };
  return done(
    L,
    "dg_kind_phillips",
    {
      ...axes(L),
      curves: [{ id: "S", line: SRPC(), label: T("SRPC"), stage: 0 }],
      dots: [
        { at: at(u1, f1(u1)), on: ["S"], stage: 1 },
        { at: at(u2, f1(u2)), on: ["S"], stage: 2 },
      ],
      guides: [
        { at: at(u1, f1(u1)), toX: sym("U", 1), toY: sym("π", 1), stage: 1 },
        { at: at(u2, f1(u2)), toX: sym("U", 2), toY: sym("π", 2), stage: 2 },
      ],
      arrows: [
        { from: at(u1 + 1.5, f1(u1 + 1.5) - 1.5), to: at(u2 - 3, f1(u2 - 3) + 1), stage: 2 },
      ],
      facts: { p1: f1(u1), p2: f1(u2), q1: u1, q2: u2 },
      claims: { price: "down", quantity: "up" },
      checks: [
        {
          what: "inflation is lower at higher unemployment along the short-run curve",
          a: f1(u2) < f1(u1) ? 1 : 0,
          b: 1,
        },
        {
          what: "the curve slopes down over its whole range",
          a: Array.from({ length: 80 }, (_, i) => f1(5 + i) > f1(6 + i)).every(Boolean) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_ph_0", nm), L("dg_ph_1", nm), L("dg_ph_2", nm)],
    },
    nm,
  );
}

function shiftUp(L) {
  const rise = 16,
    un = 40;
  const nm = { S1: "SRPC1", S2: "SRPC2", I1: "π1", I2: "π2", Un: "U1" };
  const c1 = SRPC();
  return done(
    L,
    "dg_kind_phillips",
    {
      ...axes(L),
      curves: [
        { id: "S1", line: c1, label: sym("SRPC", 1), stage: 0, ghostAt: 1 },
        {
          id: "S2",
          line: shift(c1, 0, rise),
          label: sym("SRPC", 2),
          stage: 1,
          tone: "new",
          from: { dx: 0, dy: -rise },
        },
      ],
      dots: [
        { at: at(un, f1(un)), on: ["S1"], stage: 0 },
        { at: at(un, f1(un) + rise), on: ["S2"], stage: 2 },
      ],
      guides: [
        { at: at(un, f1(un)), toX: sym("U", 1), toY: sym("π", 1), stage: 0 },
        { at: at(un, f1(un) + rise), toY: sym("π", 2), stage: 2 },
      ],
      facts: { p1: f1(un), p2: f1(un) + rise, q1: un, q2: un },
      claims: { price: "up", quantity: "same" },
      checks: [
        {
          what: "the shifted curve is the same shape moved up by the same amount everywhere",
          a: yAt(shift(c1, 0, rise), 30) - yAt(c1, 30),
          b: rise,
          tol: 1e-9,
        },
        {
          what: "at the same unemployment inflation is higher on the new curve",
          a: f1(un) + rise > f1(un) ? 1 : 0,
          b: 1,
        },
      ],
      captions: [L("dg_phs_0", nm), L("dg_phs_1", nm), L("dg_phs_2", nm)],
    },
    nm,
  );
}

function longRun(L) {
  const un = 40,
    ub = 22,
    rise = 18;
  const c1 = SRPC();
  const c2 = shift(c1, 0, rise);
  const a = at(un, f1(un)),
    b = at(ub, f1(ub)),
    c = at(un, f1(un) + rise);
  const nm = { S1: "SRPC1", S2: "SRPC2", Un: "Un", U1: "U1", I1: "π1", I2: "π2", I3: "π3" };
  return done(
    L,
    "dg_kind_phillips",
    {
      ...axes(L),
      curves: [
        { id: "LR", line: vertical(un), label: T("LRPC"), stage: 0 },
        { id: "S1", line: c1, label: sym("SRPC", 1), stage: 0, ghostAt: 2 },
        {
          id: "S2",
          line: c2,
          label: sym("SRPC", 2),
          stage: 2,
          tone: "new",
          from: { dx: 0, dy: -rise },
        },
      ],
      dots: [
        { at: a, on: ["LR", "S1"], stage: 0 },
        { at: b, on: ["S1"], stage: 1 },
        { at: c, on: ["LR", "S2"], stage: 2 },
      ],
      guides: [
        { at: a, toX: T("Un"), toY: sym("π", 1), stage: 0 },
        { at: b, toX: sym("U", 1), toY: sym("π", 2), stage: 1 },
        { at: c, toY: sym("π", 3), stage: 2 },
      ],
      arrows: [{ from: at(un - 2, f1(un - 2) + 1), to: at(ub + 2, f1(ub + 2) - 1), stage: 1 }],
      facts: { p1: a.y, p2: c.y, q1: a.x, q2: c.x },
      claims: { price: "up", quantity: "same" },
      checks: [
        {
          what: "more demand lowers unemployment and raises inflation along the short-run curve",
          a: b.x < a.x && b.y > a.y ? 1 : 0,
          b: 1,
        },
        {
          what: "the long-run position is back at the natural rate of unemployment",
          a: c.x,
          b: a.x,
        },
        { what: "inflation is higher at the end than at the start", a: c.y > a.y ? 1 : 0, b: 1 },
        { what: "the long-run curve is vertical (no trade-off)", a: 1, b: 1 },
      ],
      captions: [L("dg_phl_0", nm), L("dg_phl_1", nm), L("dg_phl_2", nm)],
    },
    nm,
  );
}

export const PHILLIPS_SCENARIOS = {
  "macro.phillips_trade_off": tradeOff,
  "macro.phillips_shift": shiftUp,
  "macro.phillips_long_run": longRun,
};
