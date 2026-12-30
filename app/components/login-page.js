// The teacher login: a page of its own at "#/login", with the two ways in explained beside the boxes.
import { esc } from "../util.js";
import { currentRoute, homeHref } from "../router.js";
import * as planner from "../planner.js";
import { loginWithPassword, loginWithWord } from "../login.js";

const LOGIN_ERRORS = {
  empty: "Enter the department password or your memorable word.",
  secure: "Teacher login needs a secure (https) connection.",
  wrong: "That password or word did not work. Please check it.",
  unset: "Your word is not set up for logging in yet. Ask for it to be saved again.",
  stale: "The department password has changed. Ask for your word to be saved again.",
  locked: "Too many wrong attempts. Wait an hour, or use the department password.",
  offline: "Could not check your word. Wait a moment, or use the department password.",
};

const field = (id, label, autocomplete) =>
  `<div class="lfield"><label for="${id}">${label}</label><div class="lbox">` +
  `<input id="${id}" type="password" autocomplete="${autocomplete}" spellcheck="false" />` +
  `<button type="button" data-show="${id}" aria-pressed="false" aria-controls="${id}">Show</button></div></div>`;

export function renderLogin(ctx) {
  const app = document.getElementById("app");
  ctx.renderTeacherBar(null);
  document.title = `Teacher login | ${ctx.cur.config.site.name}`;
  app.innerHTML =
    '<div class="loginpage"><div class="lintro"><h1>For teachers</h1>' +
    "<p>Drafts, review queue and planning.</p><dl>" +
    "<dt>Department password</dt><dd>Shared by the department. It is checked on this device and never sent.</dd>" +
    "<dt>Memorable word</dt><dd>Your own word, once it has been set up for you.</dd></dl></div>" +
    '<form class="lpanel" id="loginform" novalidate><h2>Teacher login</h2>' +
    field("pw", "Department password", "current-password") +
    field("word", "or your memorable word", "off") +
    '<p class="lerr" id="loginerr" role="alert" hidden></p>' +
    '<button class="lgo" type="submit">Log in</button>' +
    `<p class="lfoot"><a href="${homeHref()}">Back to the site</a></p></form></div>`;

  const form = app.querySelector("#loginform"),
    password = form.querySelector("#pw"),
    word = form.querySelector("#word"),
    err = form.querySelector("#loginerr"),
    button = form.querySelector(".lgo");
  form.querySelectorAll("[data-show]").forEach((b) => {
    b.onclick = () => {
      const input = form.querySelector("#" + b.dataset.show),
        show = input.type === "password";
      input.type = show ? "text" : "password";
      b.textContent = show ? "Hide" : "Show";
      b.setAttribute("aria-pressed", String(show));
    };
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    button.disabled = true;
    button.textContent = "Checking\u2026";
    try {
      // the password box wins if both are filled, and nothing is sent
      if (password.value) await loginWithPassword(password.value);
      else if (word.value) await loginWithWord(word.value);
      else throw new Error("empty");
      planner.reset(); // whoever this is must be recognised afresh
      const stillHere = currentRoute().name === "login";
      ctx.render(); // a login page shown to a teacher moves on to where they were going
      if (stillHere) window.scrollTo({ top: 0, behavior: "instant" });
    } catch (ex) {
      err.textContent = LOGIN_ERRORS[ex && ex.message] || LOGIN_ERRORS.wrong;
      err.hidden = false;
      button.disabled = false;
      button.textContent = "Log in";
    }
  };
}
