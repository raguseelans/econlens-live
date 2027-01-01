// Logging in to the teacher view. The login page asks for the department password or a teacher's own word separately,
// so that what is typed as the password, mistyped or not, is checked on this device alone and never sent anywhere.
import * as store from "./store.js";
import * as publisher from "./publish.js";
import { unlockWith } from "./crypto.js";

// The script does not mind capitals or stray spaces in a code, so neither does the lock.
export const tidyCode = (code) => code.trim().toLowerCase();

// The script's address, if the site was published with it.
async function scriptAddress() {
  try {
    const response = await fetch("/config/login.json", { cache: "no-cache" });
    const url = response.ok ? (await response.json()).script : null;
    return url && publisher.validAddress(url) ? url : null;
  } catch (e) {
    return null;
  }
}

// Both functions throw an Error whose message is "secure" or "wrong", and by word also "unset", "stale", "locked" or
// "offline".
export async function loginWithPassword(password) {
  try {
    await store.teacherLogin(password);
  } catch (e) {
    throw e.message === "secure" ? e : new Error("wrong");
  }
  publisher.forgetSettings(); // the password says nothing about who this is, so no one's code carries over
}

export async function loginWithWord(entered) {
  // the department password typed into the wrong box still works, and still stays on this device
  try {
    await store.teacherLogin(entered);
    publisher.forgetSettings();
    return;
  } catch (e) {
    if (e.message === "secure") throw e;
  }
  const url = await scriptAddress(),
    code = entered.trim();
  if (!url) throw new Error("wrong");
  let reply;
  try {
    // a device that has logged in by word before sends its token, which gets it through a pause that others caused
    const token = publisher.device()?.token;
    reply = await publisher.ask(url, { action: "login", code, token });
  } catch (e) {
    throw new Error("offline");
  }
  if (!reply.ok) {
    const why = { nolock: "unset", script: "locked" }[reply.error];
    throw new Error(why || "wrong");
  }
  try {
    await store.teacherLogin(await unlockWith(tidyCode(code), reply.lock));
  } catch (e) {
    throw new Error("stale"); // the department password has changed since this code was saved
  }
  publisher.saveSettings({ url, code, token: reply.token });
}
