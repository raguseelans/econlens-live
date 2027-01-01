// Homework links. "#/a/<id>/hw-<hash>" hides an article's answer guides on this device until the code the teacher
// holds is entered. The site has no accounts and no server, so this deters copying; it cannot prevent it.
const PREFIX = "econlens-hw:";
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const read = (id) => {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + id) || "null");
  } catch {
    return null;
  }
};
const write = (id, value) => {
  try {
    localStorage.setItem(PREFIX + id, JSON.stringify(value));
  } catch {
    // Storage blocked: the lock then lasts only while the homework address is open.
  }
};

async function hashOf(id, code) {
  const data = new TextEncoder().encode(`${id}:${code.trim().toUpperCase()}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return btoa(String.fromCharCode(...digest.slice(0, 16)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Called while drawing an article. A new homework link locks it again; the same one stays open once unlocked.
export function isLocked(id, hash) {
  let saved = read(id);
  if (hash && saved?.hash !== hash) {
    saved = { hash, open: false };
    write(id, saved);
  }
  if (saved) return !saved.open;
  return !!hash;
}

export async function unlock(id, code, hash) {
  const wanted = read(id)?.hash || hash;
  if ((await hashOf(id, code)) !== wanted) return false;
  write(id, { hash: wanted, open: true });
  return true;
}

export async function newHomework(id) {
  const random = crypto.getRandomValues(new Uint32Array(6));
  const code = [...random].map((n) => ALPHABET[n % ALPHABET.length]).join("");
  const page = location.href.split("#")[0];
  return { code, link: `${page}#/a/${encodeURIComponent(id)}/hw-${await hashOf(id, code)}` };
}
