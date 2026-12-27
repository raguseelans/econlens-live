// The owner's goals on the overview: a target for a figure the site export worked out, and how far along it is.
// The targets are kept by the planner; the figures come from teacher/dashboard.enc.
import { esc } from "../util.js";
import * as planner from "../planner.js";

const GOALS = [
  { key: "goal|approved", label: "goal_approved", value: (data) => data.counts.approved },
  {
    key: "goal|points",
    label: "goal_points",
    value: (data) =>
      data.coverage.flatMap((t) => t.topics).reduce((sum, topic) => sum + topic.covered, 0),
  },
];

function rowHtml(cur, data, goal) {
  const name = esc(cur.label(goal.label));
  return (
    `<div class="tgoal" data-goal="${goal.key}"><div><span><b>${name}</b><small></small></span>` +
    `<label>${esc(cur.label("goal_target"))} <input type="number" min="1" step="1" inputmode="numeric" aria-label="${esc(cur.label("goal_target"))}: ${name}"></label></div>` +
    '<div class="tmeter" aria-hidden="true"><i></i></div></div>'
  );
}

// Built once and then updated in place, so that a target being typed is never overwritten.
export function drawGoals(cur, data, slot, card) {
  const state = planner.state();
  if (!state.loaded) return;
  if (!slot.querySelector(".tgoal")) {
    slot.innerHTML = card(
      cur.label("overview_goals"),
      cur.label("overview_as_published"),
      GOALS.map((goal) => rowHtml(cur, data, goal)).join("") +
        '<p class="tnote err" role="status"></p>',
    );
    slot.onchange = (e) => {
      const row = e.target.closest("[data-goal]");
      if (!row) return;
      const target = Math.floor(Number(e.target.value));
      // an empty box, or anything below one, removes the target
      planner.save(row.dataset.goal, target >= 1 ? { target } : { gone: true });
    };
  }
  for (const goal of GOALS) {
    const row = slot.querySelector(`[data-goal="${goal.key}"]`),
      input = row.querySelector("input"),
      item = state.items[goal.key] || {},
      target = item.gone ? 0 : item.target || 0,
      value = goal.value(data);
    const words = !target ? "goal_no_target" : value >= target ? "goal_reached" : "goal_progress";
    row.querySelector("small").textContent = cur.label(words, { value, target });
    row.querySelector("i").style.width = `${target ? Math.min(100, (value / target) * 100) : 0}%`;
    if (document.activeElement !== input) input.value = target || "";
  }
  slot.querySelector('[role="status"]').textContent = state.problem;
}
