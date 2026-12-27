// Teacher-only files are encrypted with AES-GCM. One key is derived from the department password
// (PBKDF2) when the teacher logs in, and reused for every file. A teacher may instead type their own code, which
// unlocks a copy of the department password locked with it.

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveKey(password, info) {
  if (!window.crypto || !crypto.subtle) throw new Error("secure");
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64(info.salt), iterations: info.iter, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  await decrypt(key, info.check); // throws if the password is wrong
  return key;
}

export async function decrypt(key, blob) {
  const buf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: b64(blob.iv) },
    key,
    b64(blob.data),
  );
  return new TextDecoder().decode(buf);
}

export async function decryptJson(key, blob) {
  return JSON.parse(await decrypt(key, blob));
}

const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const LOCK_ITERATIONS = 600000;

async function codeKey(code, salt, iterations) {
  if (!window.crypto || !crypto.subtle) throw new Error("secure");
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(code),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function lockWith(code, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await codeKey(code, salt, LOCK_ITERATIONS);
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(password),
  );
  return { salt: toB64(salt), iter: LOCK_ITERATIONS, iv: toB64(iv), data: toB64(data) };
}

export async function unlockWith(code, lock) {
  return decrypt(await codeKey(code, b64(lock.salt), lock.iter), lock);
}
