// Hash routes: "#/" is the home page (the article list), "#/a/<id>" is an article, "#/topics" browses by topic, "#/t/<concept>" is a theory page.
// Any other address falls back to the home page.

export function currentRoute() {
  // "#/a/<id>" is an article; "#/a/<id>/sec-<name>" is the same article, scrolled to one of its sections.
  const art = /^#\/a\/([^/]+)(?:\/(sec-[\w-]+))?$/.exec(location.hash);
  if (art)
    return { name: "article", id: decodeURIComponent(art[1]), ...(art[2] ? { sec: art[2] } : {}) };
  const theory = /^#\/t\/([a-z0-9-]+)$/.exec(location.hash);
  if (theory) return { name: "theory", id: theory[1] };
  if (/^#\/topics\/?$/.test(location.hash)) return { name: "topics" };
  // "#/login" is the teacher login; "#/login/records/<id>" goes on to that teacher page afterwards.
  const login = /^#\/login(?:\/((?:teacher|records)(?:\/[^/]+)?))?\/?$/.exec(location.hash);
  if (login) return { name: "login", ...(login[1] ? { next: "#/" + login[1] } : {}) };
  // "#/teacher" is the teacher overview; "#/teacher/todo", "#/teacher/projects" and "#/teacher/stories" are the owner's.
  // "#/teacher/suggestions" lists what Claude proposes; "#/teacher/suggestions/<id>/<part>" is one of them.
  const suggest = /^#\/teacher\/suggestions(?:\/([^/]+)\/([a-z_]+))?\/?$/.exec(location.hash);
  if (suggest)
    return {
      name: "teacher",
      page: "suggestions",
      ...(suggest[1] ? { id: decodeURIComponent(suggest[1]), field: suggest[2] } : {}),
    };
  const teach = /^#\/teacher(?:\/(todo|projects|stories))?\/?$/.exec(location.hash);
  if (teach) return { name: "teacher", ...(teach[1] ? { page: teach[1] } : {}) };
  if (/^#\/digest\/?$/.test(location.hash)) return { name: "digest" };
  // "#/records" lists the article records (teachers only); "#/records/<id>" is one article's.
  const rec = /^#\/records(?:\/([^/]*))?$/.exec(location.hash);
  if (rec) return { name: "records", ...(rec[1] ? { id: decodeURIComponent(rec[1]) } : {}) };
  return { name: "home" };
}

export function articleHref(id, sec) {
  return "#/a/" + encodeURIComponent(id) + (sec ? "/" + sec : "");
}

export function topicsHref() {
  return "#/topics";
}

export function digestHref() {
  return "#/digest";
}

export function recordsHref(id) {
  return "#/records" + (id ? "/" + encodeURIComponent(id) : "");
}

export function teacherHref() {
  return "#/teacher";
}

export function plannerHref(page) {
  return "#/teacher/" + page;
}

// `from` is the teacher page that asked for the login, such as "#/records".
export function loginHref(from) {
  return "#/login" + (from ? from.slice(1) : "");
}

export function suggestionsHref(id, field) {
  return "#/teacher/suggestions" + (id ? `/${encodeURIComponent(id)}/${field}` : "");
}

export function homeHref() {
  return "#/";
}
