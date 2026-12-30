// Top bar buttons: light/dark, and the teacher login link or logout.
import { toggleMode } from "../theme.js";
import { currentRoute, loginHref } from "../router.js";
import * as planner from "../planner.js";
import { forgetSettings } from "../publish.js";

export function renderAccount(ctx) {
  const el = document.getElementById("account");
  // The theme switch is an icon (half-filled circle); the teacher login sits beside it in the menu bar.
  // Back shows on every page but the plain home page.
  const f = ctx.store.state.filters;
  document.getElementById("backbtn").hidden =
    currentRoute().name === "home" && !f.theme && !f.topic;
  el.innerHTML =
    '<button class="linkbtn iconbtn" id="modebtn" type="button" aria-label="Switch between light and dark mode" title="Switch between light and dark mode"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>' +
    (ctx.store.isTeacher()
      ? '<button class="linkbtn" id="logout" type="button" aria-label="Log out of teacher view">Log out</button>'
      : `<a class="linkbtn" id="login-open" href="${loginHref()}" aria-label="Teacher login"><span class="long">Teacher login</span><span class="short">Log in</span></a>`);
  document.getElementById("modebtn").onclick = toggleMode;
  const out = document.getElementById("logout");
  if (out)
    out.onclick = () => {
      ctx.store.teacherLogout();
      planner.reset();
      forgetSettings();
      ctx.render();
    };
}
