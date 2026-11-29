// What the article page calls: turn a list of scenario ids into figures, and wire up their step-through buttons.
import { buildFigure } from "./scenarios.js";
import { figureHtml, mountFigure } from "./render.js";

const uiFor = (cur) => ({
  back: cur.label("dg_back"),
  next: cur.label("dg_next"),
  play: cur.label("dg_play"),
  replay: cur.label("dg_replay"),
  stage: cur.label("dg_stage"),
});

// One figure for a scenario id, or "" if the id is not in the catalogue.
export function diagramHtml(id, cur) {
  const fig = buildFigure(id, (k, v) => cur.label(k, v));
  return fig ? figureHtml(fig, uiFor(cur)) : "";
}

export function mountDiagrams(root, cur) {
  const ui = uiFor(cur);
  root.querySelectorAll(".dgfig").forEach((f) => mountFigure(f, ui));
}
