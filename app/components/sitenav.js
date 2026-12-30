// The masthead, the menu bar across the top and the search panel. They sit above every page.
import { esc } from "../util.js";
import {
  currentRoute,
  digestHref,
  homeHref,
  plannerHref,
  recordsHref,
  teacherHref,
  topicsHref,
} from "../router.js";
import { askForTeachers } from "./teacher.js";
import { drawGlobe, scrollToEl } from "../motion.js";
import { newPlace } from "../back.js";

const NONE = { q: "", theme: "", source: "", status: "", topic: "" };

const GLASS =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// The opening screen of the home page: date, large name, tagline and a button, over a turning globe.
export function renderMast(ctx, first, second) {
  const day = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const mast = document.getElementById("mast");
  mast.innerHTML =
    '<div class="vbg"></div><div class="mast-in">' +
    `<p class="mast-date">${esc(day)}</p><p class="mast-name">${esc(first)}<b>${esc(second)}</b></p>` +
    `<p class="mast-tag">${esc(ctx.cur.config.site.tagline)}</p>` +
    `<button type="button" class="mast-cta" id="latest">${esc(ctx.cur.label("read_latest"))}</button></div>`;
  mast.querySelector("#latest").onclick = () => scrollToEl(document.getElementById("app"));
}

export function drawMast() {
  drawGlobe(document.querySelector("#mast .vbg"), { size: 1.1 });
}

// The teacher's own menu, shown in place of the public one on the teacher pages.
function teacherItems(ctx) {
  const { cur } = ctx,
    route = currentRoute(),
    current = route.page || route.name;
  const link = (name, href, key, owner = "") =>
    `<a href="${href}"${owner}${current === name ? ' aria-current="page"' : ""}>${esc(cur.label(key))}</a>`;
  return [
    link("teacher", teacherHref(), "nav_overview"),
    link("records", recordsHref(), "nav_records"),
    link("projects", plannerHref("projects"), "nav_projects", " data-owner"),
    link("todo", plannerHref("todo"), "nav_todo", " data-owner"),
    `<button type="button" id="nav-teachers" data-owner>${esc(cur.label("nav_teachers"))}</button>`,
    `<a class="viewsite" href="${homeHref()}">View site</a>`,
  ];
}

function renderTeacherNav(ctx, nav) {
  nav.setAttribute("aria-label", ctx.cur.label("nav_teacher_menu"));
  nav.innerHTML = teacherItems(ctx).join("");
  nav.onclick = (e) => {
    if (e.target.closest("#nav-teachers")) askForTeachers(ctx);
  };
  // on a phone the menu scrolls sideways; keep the current page in view
  const on = nav.querySelector('[aria-current="page"]');
  if (on && nav.scrollWidth > nav.clientWidth)
    nav.scrollLeft += on.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16;
}

// One link for the home page, one for each theme (in its colour) and one for the weekly digest.
export function renderSiteNav(ctx) {
  const { cur, store } = ctx,
    f = store.state.filters,
    route = currentRoute().name,
    nav = document.getElementById("sitenav");
  const teaching = store.isTeacher() && (route === "teacher" || route === "records");
  nav.classList.toggle("teachernav", teaching);
  if (teaching) return renderTeacherNav(ctx, nav);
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
  // first, so it is never the link that falls off the end of a narrow menu
  if (store.isTeacher())
    items.unshift(`<a href="${teacherHref()}">${esc(cur.label("nav_teacher"))}</a>`);
  nav.setAttribute("aria-label", cur.label("nav_sections"));
  nav.innerHTML = items.join("");
  nav.onclick = (e) => {
    const a = e.target.closest("a[data-go]");
    if (!a) return;
    e.preventDefault();
    const theme = a.dataset.go === "theme" ? a.dataset.theme : "";
    const home = currentRoute().name === "home";
    if (home && theme !== store.state.filters.theme) newPlace(); // so that Back returns from it
    store.state.filters = { ...NONE, theme };
    if (home) ctx.render();
    else location.hash = homeHref();
    // a theme goes straight to its stories; Home goes back to the opening screen
    setTimeout(
      () =>
        theme
          ? scrollToEl(document.getElementById("app"))
          : window.scrollTo({ top: 0, behavior: "instant" }),
      60,
    );
  };
  // On a phone the menu scrolls sideways; keep the current entry in view.
  const on = nav.querySelector('[aria-current="page"]');
  if (on && nav.scrollWidth > nav.clientWidth)
    nav.scrollLeft += on.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16;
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
      if (currentRoute().name === "home") scrollToEl(document.getElementById("app"));
      input.focus({ preventScroll: true });
    }
  };
  btn.onclick = () => set(panel.hidden);
  // the name joins the menu once the opening screen has scrolled away
  const mast = document.getElementById("mast");
  if ("IntersectionObserver" in window)
    new IntersectionObserver(
      ([en]) => document.body.classList.toggle("stuck", !en.isIntersecting),
      { rootMargin: "-60px 0px 0px 0px" },
    ).observe(mast);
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
