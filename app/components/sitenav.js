// The masthead, the menu bar across the top and the search panel. They sit above every page.
import { esc } from "../util.js";
import { currentRoute, digestHref, homeHref, topicsHref } from "../router.js";

const NONE = { q: "", theme: "", source: "", status: "", topic: "" };

const GLASS =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// The date line and the large name at the top of the home page.
export function renderMast(ctx, first, second) {
  const day = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  document.getElementById("mast").innerHTML =
    `<p class="mast-date">${esc(day)}</p><p class="mast-name">${esc(first)}<b>${esc(second)}</b></p>`;
}

// One link for the home page, one for each theme (in its colour) and one for the weekly digest.
export function renderSiteNav(ctx) {
  const { cur, store } = ctx,
    f = store.state.filters,
    route = currentRoute().name;
  const home = route === "home";
  const items = [
    `<a href="${homeHref()}" data-go="home"${home && !f.theme && !f.topic ? ' aria-current="page"' : ""}>${esc(cur.label("nav_home"))}</a>`,
    ...cur.themes.map(
      (t) =>
        `<a href="${homeHref()}" data-go="theme" data-theme="${esc(t.id)}" data-colour="${esc(t.colour_key)}"` +
        `${home && String(t.id) === f.theme && !f.topic ? ' aria-current="page"' : ""}><i aria-hidden="true"></i>${esc(t.short)}</a>`,
    ),
    `<a href="${digestHref()}"${route === "digest" ? ' aria-current="page"' : ""}>${esc(cur.label("weekly_digest"))}</a>`,
  ];
  const nav = document.getElementById("sitenav");
  nav.setAttribute("aria-label", cur.label("nav_sections"));
  // The magnifier and the name join the menu once the top bar has scrolled out of view.
  const word = document.querySelector(".topbar .wordmark");
  const tools =
    '<span class="nav-tools">' +
    `<button type="button" id="navsearch" aria-label="${esc(cur.label("search_open"))}">${GLASS}</button>` +
    `<a class="nav-brand" href="${homeHref()}">${word ? word.innerHTML : ""}</a></span>`;
  nav.innerHTML = tools + items.join("");
  nav.onclick = (e) => {
    if (e.target.closest("#navsearch")) {
      window.scrollTo(0, 0); // the search field lives under the top bar
      document.getElementById("searchbtn").click();
      return;
    }
    const a = e.target.closest("a[data-go]");
    if (!a) return;
    e.preventDefault();
    store.state.filters = {
      ...NONE,
      theme: a.dataset.go === "theme" ? a.dataset.theme : "",
    };
    if (currentRoute().name === "home") ctx.render();
    else location.hash = homeHref();
  };
  // On a phone the menu scrolls sideways; keep the current entry in view.
  const on = nav.querySelector('[aria-current="page"]');
  if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, on.offsetLeft - 16);
}

// The magnifying glass opens a search field. Typing there filters the articles on the home page.
export function initSearch(ctx) {
  const { cur, store } = ctx,
    btn = document.getElementById("searchbtn"),
    panel = document.getElementById("searchpanel");
  btn.innerHTML = GLASS;
  btn.setAttribute("aria-label", cur.label("search_open"));
  panel.innerHTML =
    '<form class="sp-form" role="search">' +
    `<input id="fq" type="search" placeholder="Search headlines, topics or terms" aria-label="${esc(cur.label("search_open"))}" autocomplete="off">` +
    `<a class="linkbtn" href="${topicsHref()}">${esc(cur.label("browse_topic"))}</a>` +
    `<button type="button" class="linkbtn" id="spclose">${esc(cur.label("search_close"))}</button></form>`;
  const input = document.getElementById("fq");
  const set = (open) => {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      input.value = store.state.filters.q;
      input.focus();
    }
  };
  btn.onclick = () => set(panel.hidden);
  const bar = document.querySelector(".topbar");
  if (bar && "IntersectionObserver" in window)
    new IntersectionObserver(([en]) =>
      document.body.classList.toggle("stuck", !en.isIntersecting),
    ).observe(bar);
  document.getElementById("spclose").onclick = () => {
    set(false);
    btn.focus();
  };
  panel.querySelector("a").onclick = () => set(false);
  panel.querySelector("form").onsubmit = (e) => e.preventDefault();
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      set(false);
      btn.focus();
    }
  };
  input.oninput = () => {
    store.state.filters = { ...store.state.filters, q: input.value, theme: "", topic: "" };
    if (currentRoute().name !== "home") location.hash = homeHref();
    else if (ctx.refreshCards) {
      ctx.refreshCards(); // redraw only the cards, so the typing is not interrupted
      renderSiteNav(ctx);
    }
  };
}
