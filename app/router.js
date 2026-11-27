// Hash routes: "#/" is the home page (Economics in the news), "#/a/<id>" is an article.
// Any other address falls back to the home page.

export function currentRoute() {
  const art = /^#\/a\/(.+)$/.exec(location.hash);
  if (art) return { name: "article", id: decodeURIComponent(art[1]) };
  return { name: "home" };
}

export function articleHref(id) {
  return "#/a/" + encodeURIComponent(id);
}

export function homeHref() {
  return "#/";
}

export function onRouteChange(fn) {
  window.addEventListener("hashchange", () => {
    fn();
    window.scrollTo(0, 0);
  });
}
