// Hash routes: "#/" is the home page (the article list), "#/a/<id>" is an article, "#/topics" browses by topic, "#/t/<concept>" is a theory page.
// Any other address falls back to the home page.

export function currentRoute() {
  // "/a/<id>/" is an article's own page ("#sec-<name>" is one of its sections), until a "#/..." link moves on.
  const own = /^\/a\/([^/]+)\/(?:index\.html)?$/.exec(location.pathname || "");
  const at = own && /^(?:#|#(sec-[\w-]+))?$/.exec(location.hash);
  if (at)
    return { name: "article", id: decodeURIComponent(own[1]), ...(at[1] ? { sec: at[1] } : {}) };
  // "/topics/<id>/" is a tag's own page; "#/topics/<id>" is the same page.
  const tagPath = /^\/topics\/([a-z0-9-]+)\/(?:index\.html)?$/.exec(location.pathname || "");
  if (tagPath && location.hash.length < 2) return { name: "tag", id: tagPath[1] };
  const tag = /^#\/topics\/([a-z0-9-]+)$/.exec(location.hash);
  if (tag) return { name: "tag", id: tag[1] };
  // "#/a/<id>" is an article; "#/a/<id>/sec-<name>" is the same article, scrolled to one of its sections.
  const art = /^#\/a\/([^/]+)(?:\/(sec-[\w-]+|hw-[\w-]+))?$/.exec(location.hash);
  if (art) {
    const route = { name: "article", id: decodeURIComponent(art[1]) };
    if (art[2]?.startsWith("hw-")) route.hw = art[2].slice(3);
    else if (art[2]) route.sec = art[2];
    return route;
  }
  const theory = /^#\/t\/([a-z0-9-]+)$/.exec(location.hash);
  if (theory) return { name: "theory", id: theory[1] };
  if (/^#\/topics\/?$/.test(location.hash)) return { name: "topics" };
  if (/^#\/privacy\/?$/.test(location.hash)) return { name: "privacy" };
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

export function tagHref(id) {
  return "#/topics/" + id;
}

export function privacyHref() {
  return "#/privacy";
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

// The address bar for what is on screen: a published article shows its own page's address, and everything else
// is a "#/..." address at the top of the site. Null when the address is already right.
export function tidyAddress(route, published) {
  const now = location.pathname + location.hash;
  let want = null;
  if (route.name === "article" && published && !route.sec)
    want = `/a/${encodeURIComponent(route.id)}/`;
  else if (route.name === "tag" && published) want = `/topics/${route.id}/`;
  else if (
    /^\/(a|topics)\//.test(location.pathname) &&
    location.hash.startsWith("#/") &&
    !route.sec
  )
    want = "/" + location.hash;
  return want && want !== now ? want : null;
}

export function homeHref() {
  return "#/";
}
