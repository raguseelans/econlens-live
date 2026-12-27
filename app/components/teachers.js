// The owner's list of who may publish: give a teacher a code, change it, or cancel it. Kept by the Google script.
import { esc } from "../util.js";
import * as publisher from "../publish.js";
import * as store from "../store.js";
import { lockWith } from "../crypto.js";
import { tidyCode } from "../login.js";

export function openTeachers() {
  const dialog = document.createElement("dialog");
  dialog.className = "editor no-print";
  dialog.innerHTML =
    '<form><h2>Teachers who can publish</h2><ul class="teachers"></ul>' +
    '<p class="err" hidden></p><p class="done" role="status"></p>' +
    '<div class="add" hidden><label>Teacher\u2019s name<input name="teacher" maxlength="60" autocomplete="off"></label>' +
    '<label>A memorable word for them (8 characters or more; two unrelated words are best)<input name="newcode" autocomplete="off"></label>' +
    '<label>The department password, so that the word can open the teacher view<input name="deppass" type="password" autocomplete="off"></label>' +
    '<p class="hint">Using a name already listed changes their word. It is all they need to log in and publish.</p></div>' +
    '<div class="row"><button type="button" class="btn close">Close</button>' +
    '<button type="submit" class="btn primary" hidden>Save word</button></div></form>';
  document.body.appendChild(dialog);
  const list = dialog.querySelector(".teachers"),
    err = dialog.querySelector(".err"),
    done = dialog.querySelector(".done"),
    form = dialog.querySelector("form"),
    submit = dialog.querySelector('[type="submit"]');
  dialog.addEventListener("close", () => dialog.remove());
  dialog.querySelector(".close").onclick = () => dialog.close();

  const send = async (request, message) => {
    err.hidden = true;
    done.textContent = "Asking your script\u2026";
    submit.disabled = true;
    const reply = await publisher.manage(request);
    submit.disabled = false;
    done.textContent = reply.ok ? message : "";
    if (!reply.ok) {
      err.textContent = reply.why;
      err.hidden = false;
      return false;
    }
    dialog.querySelector(".add").hidden = submit.hidden = false;
    list.innerHTML = reply.names
      .map(
        (n) =>
          `<li>${esc(n)} <small>${reply.login && reply.login.includes(n) ? "can log in with their word" : "publishing only: save their word again to let them log in"}</small> ${
            n === reply.owner
              ? "(you)"
              : `<button type="button" class="linkbtn inline" data-name="${esc(n)}">Cancel word</button>`
          }</li>`,
      )
      .join("");
    list.querySelectorAll("[data-name]").forEach((b) => {
      b.onclick = () => {
        const name = b.dataset.name;
        if (confirm(`Stop ${name} publishing? Their saved drafts are deleted too.`))
          send({ action: "removeTeacher", name }, `${name} can no longer publish.`);
      };
    });
    return reply;
  };

  const refuse = (why) => {
    done.textContent = "";
    err.textContent = why;
    err.hidden = false;
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = form.elements.teacher.value.trim().replace(/\s+/g, " "),
      newCode = form.elements.newcode.value.trim(),
      password = form.elements.deppass.value;
    err.hidden = true;
    done.textContent = "Saving\u2026"; // locking the password takes a moment
    submit.disabled = true;
    let lock;
    try {
      await store.checkPassword(password);
      lock = await lockWith(tidyCode(newCode), password);
    } catch (ex) {
      submit.disabled = false;
      return refuse("That is not the department password of this site.");
    }
    const reply = await send({ action: "setTeacher", name, newCode, lock }, "");
    if (!reply) return;
    const same = (n) => n.toLowerCase() === name.toLowerCase();
    // your own word has changed, so this device carries on with the new one
    if (same(reply.owner))
      publisher.saveSettings(
        { url: publisher.settings().url, code: newCode },
        publisher.remembered(),
      );
    done.textContent =
      reply.login && reply.login.some(same)
        ? `Saved. ${name} can now log in with that word.`
        : "Saved for publishing only. Update your Google script to let them log in with it.";
    form.reset();
  };
  dialog.showModal();
  send({ action: "teachers" }, "");
}
