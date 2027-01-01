// What the site counts, and the switch that turns the counting off on this device.
import { countingOff, setCounting } from "../analytics.js";
import { homeHref } from "../router.js";
import { esc } from "../util.js";

const THEIR_POLICY = "https://www.goatcounter.com/help/privacy";

export function renderPrivacy(ctx) {
  const { cur } = ctx,
    L = (k) => esc(cur.label(k)),
    app = document.getElementById("app");
  ctx.renderTeacherBar(null);
  const draw = () => {
    const off = countingOff();
    app.innerHTML =
      `<div class="dash privacy" style="padding-top:0"><p><a href="${homeHref()}">&larr; ${L("nav_home")}</a></p>` +
      `<h1>${L("privacy_title")}</h1><p>${L("privacy_intro")}</p><p>${L("privacy_what")}</p>` +
      `<p>${L("privacy_service")} <a href="${THEIR_POLICY}" target="_blank" rel="noopener noreferrer">${L("privacy_their_policy")}</a></p>` +
      `<p>${L("privacy_device")}</p>` +
      `<p><b>${L(off ? "privacy_is_off" : "privacy_is_on")}</b></p>` +
      `<button type="button" class="btn" id="countswitch">${L(off ? "privacy_turn_on" : "privacy_turn_off")}</button></div>`;
    document.getElementById("countswitch").onclick = () => {
      setCounting(countingOff());
      draw();
      document.getElementById("countswitch").focus();
    };
  };
  draw();
  document.title = `${cur.label("privacy_title")} | ${cur.config.site.name}`;
}
