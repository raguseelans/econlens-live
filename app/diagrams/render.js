// Draws a computed figure as SVG, and runs its step-through. A figure is plain data (see scenarios.js): lines, points,
// shaded areas, arrows, each tagged with the step it appears at. Nothing in here knows any economics or any wording:
// axis names, captions and the alt text arrive already worded from the curriculum config.
import { esc } from "../util.js";
import { clip, isPoly, isVertical } from "./geometry.js";

// The points a curve is drawn through: the inside of the drawing, or the whole curve when it must reach the axes.
export const curvePts = (c) => (c.full && isPoly(c.line) ? c.line.pts : clip(c.line));

export const W = 384,
  H = 292,
  PL = 48,
  PR = 326,
  PT = 26,
  PB = 248;
export const px = (x) => PL + (x * (PR - PL)) / 100;
export const py = (y) => PB - (y * (PB - PT)) / 100;

const CHAR = 8.4; // average label width in the 11px type, for placing and for the overlap checks

// "P" with a subscript "1": the text, and its width.
export const symText = (s) => (s.text !== undefined ? s.text : s.name + (s.sub || ""));
const symSvg = (s) =>
  s.text !== undefined
    ? esc(s.text)
    : esc(s.name) + (s.sub ? `<tspan class="sb" dy="2.5">${esc(s.sub)}</tspan>` : "");
const symWidth = (s) => symText(s).length * CHAR;

// Every piece of text on the figure with where it sits, so a test can check nothing collides or leaves the drawing.
export function labelBoxes(fig) {
  const out = [];
  const add = (id, x, y, anchor, s, stage, gone) => {
    const w = symWidth(s);
    const left = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
    out.push({ id, x: left, y: y - 9, w, h: 11, stage, gone, anchor, px: x, py: y, sym: s });
  };
  (fig.curves || []).forEach((c) => {
    if (!c.label) return;
    const p = curveLabelPos(c);
    add("curve:" + c.id, p.x, p.y, p.anchor, c.label, c.stage || 0, c.gone);
  });
  (fig.guides || []).forEach((g, i) => {
    if (g.toX)
      add(`gx${i}`, px(g.at.x) + (g.nudgeX || 0), PB + 13, "middle", g.toX, g.stage || 0, g.gone);
    if (g.toY)
      add(`gy${i}`, PL - 6, py(g.at.y) + 3.5 + (g.nudgeY || 0), "end", g.toY, g.stage || 0, g.gone);
  });
  (fig.dots || []).forEach((d, i) => {
    if (d.label)
      add(
        `dot${i}`,
        px(d.at.x) + (d.dx ?? 7),
        py(d.at.y) + (d.dy ?? -6),
        d.anchor || "start",
        d.label,
        d.stage || 0,
        d.gone,
      );
  });
  (fig.notes || []).forEach((n, i) =>
    add(`note${i}`, px(n.at.x), py(n.at.y), n.anchor || "middle", n.sym, n.stage || 0, n.gone),
  );
  return out;
}

// Where a curve's name goes: just past its right-hand end (above a vertical line).
function curveLabelPos(c) {
  const p = rawLabelPos(c);
  return c.labelDy ? { ...p, y: p.y + c.labelDy } : p;
}
function rawLabelPos(c) {
  if (isVertical(c.line)) return { x: px(c.line.x), y: PT - 8, anchor: "middle" };
  const cp = curvePts(c);
  const e = cp.reduce((m, p) => (p.x > m.x || (p.x === m.x && p.y > m.y) ? p : m), cp[0]);
  const x = px(e.x),
    y = py(e.y);
  if (e.y >= 97)
    return c.labelLeft
      ? { x: x - 5, y: y - 3, anchor: "end" }
      : { x: x + 4, y: y - 3, anchor: "start" };
  if (e.y <= 9)
    return c.labelLeft
      ? { x: x - 5, y: y + 4, anchor: "end" }
      : { x: x + 5, y: y + 4, anchor: "start" };
  return c.labelLeft
    ? { x: x - 5, y: y + 3.5, anchor: "end" }
    : { x: x + 5, y: y + 3.5, anchor: "start" };
}

const pts = (poly) => poly.map((p) => `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(" ");
const data = (stage, extra = "", gone) =>
  ` data-s="${stage || 0}"${gone !== undefined ? ` data-gone="${gone}"` : ""}${extra}`;

export function figureSvg(fig, uid, ui) {
  const last = fig.captions.length - 1;
  // an element that goes away at a later step (a profit competed away) is already gone on the finished figure
  const gone = (e) => (e.gone !== undefined && e.gone <= last ? " gone" : "");
  const ghost = (c) => (c.ghostAt !== undefined ? ` data-ghost="${c.ghostAt}"` : "");
  let defs =
    `<marker id="dga-${uid}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" class="dg-ah"/></marker>` +
    `<pattern id="dgh-${uid}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" class="dg-loss-bg"/><line x1="0" y1="0" x2="0" y2="5" class="dg-loss-ln"/></pattern>` +
    `<clipPath id="dgc-${uid}"><rect x="${PL}" y="${PT - 6}" width="${PR - PL + 8}" height="${PB - PT + 6}"/></clipPath>`;
  let s = `<svg class="dg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="dgt-${uid}" data-last="${last}" data-at="${last}"><title id="dgt-${uid}">${esc(fig.alt)}</title><defs>${defs}</defs>`;
  // areas first, so lines sit over them
  (fig.areas || []).forEach((a) => {
    s += `<polygon class="dgel dg-area ${a.tone}${gone(a)}"${data(a.stage, "", a.gone)} points="${pts(a.poly)}"${a.tone === "loss" ? ` fill="url(#dgh-${uid})"` : ""}/>`;
  });
  // dotted guides to the axes
  (fig.guides || []).forEach((g) => {
    const x = px(g.at.x),
      y = py(g.at.y);
    s += `<g class="dgel dg-guide${gone(g)}"${data(g.stage, "", g.gone)}>`;
    if (g.toX) s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${PB}"/>`;
    if (g.toY) s += `<line x1="${PL}" y1="${y}" x2="${x}" y2="${y}"/>`;
    s += "</g>";
  });
  // axes
  s +=
    `<path class="dg-axis" d="M${PL} ${PT - 6}V${PB}H${PR + 8}"/>` +
    `<path class="dg-ah" d="M${PL - 3.5} ${PT - 3}L${PL} ${PT - 10}L${PL + 3.5} ${PT - 3}zM${PR + 5} ${PB - 3.5}L${PR + 12} ${PB}L${PR + 5} ${PB + 3.5}z"/>`;
  // lines
  s += `<g clip-path="url(#dgc-${uid})">`;
  (fig.curves || []).forEach((c) => {
    const slide = c.from
      ? ` style="--fx:${(c.from.dx * (PR - PL)) / 100}px;--fy:${(-c.from.dy * (PB - PT)) / 100}px"`
      : "";
    s += `<polyline class="dgel dg-curve ${c.tone || "base"}${c.from ? " slide" : ""}${gone(c)}"${data(c.stage, ghost(c), c.gone)}${slide} points="${pts(curvePts(c))}"/>`;
  });
  s += "</g>";
  (fig.arrows || []).forEach((a) => {
    s += `<line class="dgel dg-arrow${gone(a)}"${data(a.stage, "", a.gone)} x1="${px(a.from.x).toFixed(1)}" y1="${py(a.from.y).toFixed(1)}" x2="${px(a.to.x).toFixed(1)}" y2="${py(a.to.y).toFixed(1)}" marker-end="url(#dga-${uid})"${a.double ? ` marker-start="url(#dga-${uid})"` : ""}/>`;
  });
  (fig.dots || []).forEach((d) => {
    s += `<circle class="dgel dg-dot${gone(d)}"${data(d.stage, "", d.gone)} cx="${px(d.at.x).toFixed(1)}" cy="${py(d.at.y).toFixed(1)}" r="3.4"/>`;
  });
  // text
  labelBoxes(fig).forEach((l) => {
    const cls = l.id.startsWith("curve")
      ? "dg-name"
      : l.id.startsWith("note")
        ? "dg-note"
        : "dg-tick";
    s += `<text class="dgel ${cls}${gone(l)}"${data(l.stage, (fig.curves || []).some((c) => "curve:" + c.id === l.id && c.ghostAt !== undefined) ? ` data-ghost="${fig.curves.find((c) => "curve:" + c.id === l.id).ghostAt}"` : "", l.gone)} x="${l.px.toFixed(1)}" y="${l.py.toFixed(1)}" text-anchor="${l.anchor}">${symSvg(l.sym)}</text>`;
  });
  s += `<text class="dg-axname" x="${PL + 6}" y="${PT - 12}">${esc(fig.y)}</text><text class="dg-axname" x="${PR + 12}" y="${PB + 30}" text-anchor="end">${esc(fig.x)}</text>`;
  return s + "</svg>";
}

// ---------------------------------------------------------------- flow diagrams: boxes joined by arrows (the circular flow)
const LINE = 13;
const nodeLineY = (n, i) => n.y + n.h / 2 + (i - (n.lines.length - 1) / 2) * LINE + 4;

// Every piece of text in a flow diagram with where it sits, for the overlap checks.
export function flowLabelBoxes(fig) {
  const out = [];
  fig.nodes.forEach((n) =>
    n.lines.forEach((t, i) => {
      const w = t.length * CHAR;
      out.push({
        id: `node:${n.id}:${i}`,
        x: n.x + n.w / 2 - w / 2,
        y: nodeLineY(n, i) - 9,
        w,
        h: 11,
        stage: n.stage || 0,
      });
    }),
  );
  (fig.links || []).forEach((l) => {
    if (!l.label) return;
    l.label.lines.forEach((t, i) => {
      const w = t.length * CHAR;
      const x =
        l.label.anchor === "end"
          ? l.label.x - w
          : l.label.anchor === "start"
            ? l.label.x
            : l.label.x - w / 2;
      out.push({
        id: `link:${l.id}:${i}`,
        x,
        y: l.label.y + i * LINE - 9,
        w,
        h: 11,
        stage: l.stage || 0,
      });
    });
  });
  (fig.texts || []).forEach((t, k) =>
    t.lines.forEach((ln, i) => {
      const w = ln.length * CHAR;
      out.push({
        id: `text:${k}:${i}`,
        x: t.x - w / 2,
        y: t.y + i * LINE - 9,
        w,
        h: 11,
        stage: t.stage || 0,
      });
    }),
  );
  return out;
}

export function flowSvg(fig, uid) {
  const last = fig.captions.length - 1;
  const gone = (e) => (e.gone !== undefined && e.gone <= last ? " gone" : "");
  let s = `<svg class="dg dgflow" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="dgt-${uid}" data-last="${last}" data-at="${last}"><title id="dgt-${uid}">${esc(fig.alt)}</title>`;
  s += `<defs><marker id="dga-${uid}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" class="dg-ah"/></marker></defs>`;
  fig.nodes.forEach((n) => {
    s += `<g class="dgel${gone(n)}"${data(n.stage, "", n.gone)}><rect class="dg-node" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8"/>`;
    // a box picked out at a later step, such as the outcome of a game
    if (n.mark !== undefined)
      s += `<rect class="dgel dg-mark${n.mark > last ? " hide" : ""}"${data(n.mark)} x="${n.x + 3}" y="${n.y + 3}" width="${n.w - 6}" height="${n.h - 6}" rx="6"/>`;
    n.lines.forEach((t, i) => {
      s += `<text class="dg-name" x="${n.x + n.w / 2}" y="${nodeLineY(n, i)}" text-anchor="middle">${esc(t)}</text>`;
    });
    s += "</g>";
  });
  (fig.links || []).forEach((l) => {
    s += `<g class="dgel${gone(l)}"${data(l.stage, "", l.gone)}><line class="dg-link ${l.tone || ""}" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" marker-end="url(#dga-${uid})"/>`;
    if (l.label)
      l.label.lines.forEach((t, i) => {
        s += `<text class="dg-tick" x="${l.label.x}" y="${l.label.y + i * LINE}" text-anchor="${l.label.anchor || "middle"}">${esc(t)}</text>`;
      });
    s += "</g>";
  });
  (fig.texts || []).forEach((t) => {
    s += `<g class="dgel${gone(t)}"${data(t.stage, "", t.gone)}>`;
    t.lines.forEach((ln, i) => {
      s += `<text class="dg-name" x="${t.x}" y="${t.y + i * LINE}" text-anchor="middle">${esc(ln)}</text>`;
    });
    s += "</g>";
  });
  return s + "</svg>";
}

let seq = 0;

// A drawing with its caption, legend and step-through buttons. It starts on the last step, so it is complete when
// printed, when scripts fail and when the reader would rather not wait; "Play" runs it from the start.
export function figureHtml(fig, ui) {
  const uid = "f" + ++seq;
  const last = fig.captions.length - 1;
  const legend = (fig.legend || [])
    .map(
      (l) =>
        `<li class="dgel${l.gone !== undefined && l.gone <= last ? " gone" : ""}" data-s="${l.stage || 0}"${l.gone !== undefined ? ` data-gone="${l.gone}"` : ""}><i class="sw ${l.tone}"></i>${esc(l.text)}</li>`,
    )
    .join("");
  const multi = last > 0;
  // a figure of several panels (a firm and its market, two markets and the total): each its own drawing, one step-through
  const panels = fig.panels || null;
  const drawing = panels
    ? `<div class="dgpanels">${panels
        .map(
          (p, i) =>
            `<div class="dgpanel1">${p.title ? `<p class="dgptitle">${esc(p.title)}</p>` : ""}${figureSvg({ ...p, captions: fig.captions, alt: i === 0 ? fig.alt : p.title || "" }, `${uid}-${i}`, ui)}</div>`,
        )
        .join("")}</div>`
    : fig.nodes
      ? flowSvg(fig, uid)
      : figureSvg(fig, uid, ui);
  return (
    `<figure class="dgfig${panels ? " multi" : ""}" data-last="${last}" data-captions="${esc(JSON.stringify(fig.captions))}">` +
    drawing +
    (legend ? `<ul class="dglegend">${legend}</ul>` : "") +
    `<figcaption><span class="dgcap" aria-live="polite">${esc(fig.captions[last])}</span></figcaption>` +
    (multi
      ? `<div class="dgctl"><button type="button" class="dgbtn" data-act="back" aria-label="${esc(ui.back)}">&#8592;</button>` +
        `<span class="dgstep">${esc(ui.stage.replace("{n}", last + 1).replace("{total}", last + 1))}</span>` +
        `<button type="button" class="dgbtn" data-act="next" aria-label="${esc(ui.next)}">&#8594;</button>` +
        `<button type="button" class="dgbtn play" data-act="play">${esc(ui.play)}</button></div>`
      : "") +
    "</figure>"
  );
}

// Wire up the buttons in a figure: back, next, and play (which steps through on its own).
export function mountFigure(fig, ui) {
  if (fig.dataset.mounted) return;
  fig.dataset.mounted = "1";
  const svg = fig.querySelector("svg.dg");
  const last = +fig.dataset.last;
  const captions = JSON.parse(fig.dataset.captions);
  const cap = fig.querySelector(".dgcap"),
    step = fig.querySelector(".dgstep");
  let timer = null;
  const set = (n) => {
    n = Math.max(0, Math.min(last, n));
    svg.dataset.at = n;
    fig.dataset.at = n;
    fig.querySelectorAll("[data-s]").forEach((el) => {
      el.classList.toggle("hide", +el.dataset.s > n);
      if (el.dataset.gone !== undefined) el.classList.toggle("gone", n >= +el.dataset.gone);
    });
    fig
      .querySelectorAll("[data-ghost]")
      .forEach((el) => el.classList.toggle("ghost", +el.dataset.ghost <= n));
    cap.textContent = captions[n];
    if (step) step.textContent = ui.stage.replace("{n}", n + 1).replace("{total}", last + 1);
    const play = fig.querySelector(".play");
    if (play) play.textContent = n >= last ? ui.replay : ui.play;
    fig.querySelector('[data-act="back"]')?.toggleAttribute("disabled", n <= 0);
    fig.querySelector('[data-act="next"]')?.toggleAttribute("disabled", n >= last);
    return n;
  };
  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };
  const cur = () => +svg.dataset.at;
  fig.querySelector('[data-act="back"]')?.addEventListener("click", () => (stop(), set(cur() - 1)));
  fig.querySelector('[data-act="next"]')?.addEventListener("click", () => (stop(), set(cur() + 1)));
  fig.querySelector('[data-act="play"]')?.addEventListener("click", () => {
    stop();
    set(0);
    timer = setInterval(() => {
      if (set(cur() + 1) >= last) stop();
    }, 1700);
  });
  set(last);
}
