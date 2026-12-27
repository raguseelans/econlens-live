// Top bar buttons (light/dark, teacher login and logout) and the login dialog.
import { toggleMode } from "../theme.js";
import { currentRoute } from "../router.js";
import * as planner from "../planner.js";
import { forgetSettings } from "../publish.js";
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
      : '<button class="linkbtn" id="login-open" type="button" aria-label="Teacher login"><span class="long">Teacher login</span><span class="short">Log in</span></button>');
  document.getElementById("modebtn").onclick = toggleMode;
  const out = document.getElementById("logout"),
    open = document.getElementById("login-open");
  if (out)
    out.onclick = () => {
      ctx.store.teacherLogout();
      planner.reset();
      forgetSettings();
      ctx.render();
    };
  if (open)
    open.onclick = () => {
      document.getElementById("login").showModal();
      document.getElementById("pw").focus();
    };
}

export function initLogin(ctx) {
  const dialog = document.getElementById("login"),
    err = document.getElementById("loginerr");
  document.getElementById("logincancel").onclick = () => dialog.close();
  document.getElementById("loginform").onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    const password = document.getElementById("pw"),
      word = document.getElementById("word"),
      button = e.target.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      // the password box wins if both are filled, and nothing is sent
      if (password.value) await loginWithPassword(password.value);
      else if (word.value) await loginWithWord(word.value);
      else throw new Error("empty");
      planner.reset(); // whoever this is must be recognised afresh
      password.value = word.value = "";
      dialog.close();
      ctx.render();
    } catch (ex) {
      err.textContent = LOGIN_ERRORS[ex && ex.message] || LOGIN_ERRORS.wrong;
      err.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
}
