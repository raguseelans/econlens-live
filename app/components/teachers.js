// The owner's list of who may publish: give a teacher a code, change it, or cancel it. Kept by the Google script.
import { esc } from "../util.js";
import * as publisher from "../publish.js";

export function openTeachers() {
  const dialog = document.createElement("dialog");
  dialog.className = "editor no-print";
  dialog.innerHTML =
    '<form><h2>Teachers who can publish</h2><ul class="teachers"></ul>' +
    '<p class="err" hidden></p><p class="done" role="status"></p>' +
    '<div class="add" hidden><label>Teacher\u2019s name<input name="teacher" maxlength="60" autocomplete="off"></label>' +
    '<label>A memorable code for them (8 characters or more)<input name="newcode" autocomplete="off"></label>' +
    '<p class="hint">Using a name already listed changes that code. They also need the web app address and the teacher password.</p></div>' +
    '<div class="row"><button type="button" class="btn close">Close</button>' +
    '<button type="submit" class="btn primary" hidden>Save code</button></div></form>';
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
          `<li>${esc(n)} ${
            n === reply.owner
              ? "(you)"
              : `<button type="button" class="linkbtn inline" data-name="${esc(n)}">Cancel code</button>`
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
    return true;
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = form.elements.teacher.value.trim(),
      newCode = form.elements.newcode.value;
    if (await send({ action: "setTeacher", name, newCode }, `Code saved for ${name}.`))
      form.reset();
  };
  dialog.showModal();
  send({ action: "teachers" }, "");
}
