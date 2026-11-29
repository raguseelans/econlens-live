// Small helpers shared by every scenario: how names are written, the standard axes and curves, and how a figure is finished.
import { line, sample } from "./geometry.js";

export const sym = (name, sub) => ({ name, sub: sub === undefined ? "" : String(sub) });
export const T = (text) => ({ text });
export const at = (x, y) => ({ x, y });
export const plain = (name, sub) => name + (sub === undefined ? "" : sub);
export const dirOf = (a, b) => (b > a + 1e-9 ? "up" : b < a - 1e-9 ? "down" : "same");
export const swing = (a, b) => (b >= a ? "up" : "down");

export const market = (L) => ({ x: L("dg_axis_quantity"), y: L("dg_axis_price") });
export const macro = (L) => ({ x: L("dg_axis_real_gdp"), y: L("dg_axis_price_level") });
export const costsBenefits = (L) => ({ x: L("dg_axis_quantity"), y: L("dg_axis_costs_benefits") });

export const D0 = () => line(95, -1); // demand, and the private marginal benefit
export const S0 = () => line(12, 0.8); // supply, and the private marginal cost
export const AD0 = () => line(110, -1);
export const SR0 = () => line(20, 0.8);

// Finish a figure: every step's caption, and the alt text made from them.
export function done(L, kind, fig, nm) {
  return { ...fig, alt: [L(kind), ...fig.captions].join(" "), nm };
}
export const words = (L, p, q) => ({
  pd: L(p === "up" ? "dg_rises" : "dg_falls"),
  qd: L(q === "up" ? "dg_rises" : "dg_falls"),
});

// The axes of the labour market diagrams and of the firm diagrams.
export const labour = (L) => ({ x: L("dg_axis_employment"), y: L("dg_axis_wage") });
export const firmAxes = (L) => ({ x: L("dg_axis_output"), y: L("dg_axis_costs_revenue") });

// The output where a rising curve f reaches the value y (bisection on [lo, hi]); the firm's marginal cost falls
// at first, so "where MC meets the price" must be the rising part.
export function solveRising(f, y, lo, hi) {
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// The area between two functions from a to b, by fine slices (for shaded areas with a curved edge).
export function integrate(f, a, b, n = 4000) {
  let s = 0;
  const h = (b - a) / n;
  for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h) * h;
  return s;
}

// The Keynesian aggregate supply curve: almost flat while there is spare capacity, rising as it is used up, vertical at
// full-employment output.
export const YFE = 70;
export function keynesianAS() {
  const f = (x) => (x <= 30 ? 24 + 0.12 * x : 27.6 + 44 * Math.pow((x - 30) / (YFE - 30), 3));
  const c = sample(f, 2, YFE, 1);
  c.pts.push({ x: YFE, y: 98 });
  return c;
}
