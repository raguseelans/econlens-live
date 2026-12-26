// Hash routes: "#/" is the home page (the article list), "#/a/<id>" is an article, "#/topics" browses by topic.
// Any other address falls back to the home page.

export function currentRoute() {
  // "#/a/<id>" is an article; "#/a/<id>/sec-<name>" is the same article, scrolled to one of its sections.
  const art = /^#\/a\/([^/]+)(?:\/(sec-[\w-]+))?$/.exec(location.hash);
  if (art)
    return { name: "article", id: decodeURIComponent(art[1]), ...(art[2] ? { sec: art[2] } : {}) };
  if (/^#\/topics\/?$/.test(location.hash)) return { name: "topics" };
  // "#/teacher" is the teacher overview; "#/teacher/todo" and "#/teacher/projects" are the owner's planner.
  const teach = /^#\/teacher(?:\/(todo|projects))?\/?$/.exec(location.hash);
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

export function homeHref() {
  return "#/";
}

export function onRouteChange(fn) {
  window.addEventListener("hashchange", async () => {
    await fn();
    if (!currentRoute().sec) window.scrollTo(0, 0); // a section link scrolls to its section instead
  });
}
