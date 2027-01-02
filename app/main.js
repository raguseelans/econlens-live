// Start-up: load the config and index, then draw whichever page the address asks for.
import * as store from "./store.js";
import { makeCurriculum } from "./curriculum.js";
import { currentRoute, privacyHref, teacherHref, tidyAddress } from "./router.js";
import { initBack, goBack } from "./back.js";
import { initMode } from "./theme.js";
import { esc, focusHeading, jumpToSection } from "./util.js";
import { renderAccount } from "./components/chrome.js";
import { renderLogin } from "./components/login-page.js";
import { renderTeacherBar } from "./components/teacher.js";
import { renderHome } from "./components/home.js";
import { renderArticle } from "./components/article.js";
import { renderTopics } from "./components/topics.js";
import { renderTagPage } from "./components/tagpage.js";
import { renderTheoryPage } from "./components/theorypage.js";
import { renderDigest } from "./components/digest.js";
import { renderPrivacy } from "./components/privacy.js";
import { countPage } from "./analytics.js";
import { renderRecords } from "./components/records.js";
import { renderBoard } from "./components/overview.js";
import { renderPlanner } from "./components/planner-pages.js";
import { renderSuggestions } from "./components/suggestions-page.js";
import { renderStories } from "./components/story-page.js";
import { initSearch, renderMast, renderSiteNav, drawMast } from "./components/sitenav.js";
import { initMotion, leavePage } from "./motion.js";

const ctx = {
  store,
  cur: null,
  refreshCards: null,
  isTeacher: () => store.isTeacher(),
  render: () => render(true),
  rerender: () => render(true),
  openSection: (id) => jumpToSection(id),
  renderTeacherBar: (art) => renderTeacherBar(ctx, art),
};

let shown = null; // the article on screen, so a link to one of its sections only scrolls

// The address a page is counted under. Teacher pages, and addresses with nothing behind them, are not counted.
function countedPath({ name, id }) {
  if (name === "article")
    return store.state.index.articles.some((e) => e.id === id) ? `/a/${id}/` : null;
  if (name === "tag") return Object.hasOwn(store.state.tags, id) ? `/topics/${id}/` : null;
  return { home: "/", topics: "/topics/", digest: "/digest", privacy: "/privacy" }[name] || null;
}

async function render(force) {
  let route = currentRoute();
  if (route.name === "login" && store.isTeacher()) {
    // the page that asked for the login is the one before this, so go back to it
    if (route.next && history.state?.step > 0) return history.back();
    history.replaceState(history.state, "", route.next || teacherHref());
    route = currentRoute();
  }
  if (!force && !route.hw && route.name === "article" && shown === route.id) {
    if (route.sec) jumpToSection(route.sec);
    return;
  }
  const published =
    route.name === "tag"
      ? Object.hasOwn(store.state.tags, route.id)
      : !store.isTeacher() && store.state.index.articles.some((e) => e.id === route.id);
  const address = tidyAddress(route, published);
  if (address) history.replaceState(history.state, "", address);
  document.body.dataset.colour = "";
  document.body.dataset.page = route.name;
  if (shown !== null || route.name !== "home") leavePage();
  ctx.refreshCards = null;
  renderAccount(ctx);
  renderSiteNav(ctx);
  shown = null;
  if (route.name === "article") {
    await renderArticle(ctx, route.id);
    shown = route.id;
  } else if (route.name === "theory") await renderTheoryPage(ctx, route.id);
  else if (route.name === "topics") renderTopics(ctx);
  else if (route.name === "tag") await renderTagPage(ctx, route.id);
  else if (route.name === "login") renderLogin(ctx);
  else if (route.name === "digest") renderDigest(ctx);
  else if (route.name === "privacy") renderPrivacy(ctx);
  else if (route.page === "suggestions") {
    if (store.isTeacher()) await renderSuggestions(ctx, route);
    else location.replace(teacherHref()); // the overview asks for the login
  } else if (route.name === "teacher" && route.page === "stories") renderStories(ctx);
  else if (route.name === "teacher" && route.page) renderPlanner(ctx, route.page);
  else if (route.name === "teacher") await renderBoard(ctx);
  else if (route.name === "records") await renderRecords(ctx, route.id);
  else renderHome(ctx);
  const page = countedPath(route);
  if (page) countPage(page); // before any section opens, so that it belongs to this page
  if (route.sec) jumpToSection(route.sec);
  else if (route.name === "login") document.getElementById("pw").focus({ preventScroll: true });
  else focusHeading();
  if (route.name === "home") drawMast();
}

// the loading wordmark, set up in index.html
const booted = () => document.documentElement.classList.remove("booting", "slow", "stuck");

async function start() {
  initMode();
  initMotion();
  try {
    await store.init();
    ctx.cur = makeCurriculum(store.state.config);
  } catch (e) {
    document.getElementById("app").innerHTML =
      `<div class="dash"><p class="empty">${esc(e.message || "The articles could not be loaded. Please refresh the page.")}</p></div>`;
    booted();
    return;
  }
  const site = ctx.cur.config.site;
  const [, first, second] = /^([A-Z][a-z]+)([A-Z].*)$/.exec(site.name) || [, site.name, ""];
  document.querySelector(".brand").innerHTML =
    `<span class="wordmark">${esc(first)}<b>${esc(second)}</b></span><span class="tag-line">${esc(site.tagline)}</span>`;
  renderMast(ctx, first, second);
  initSearch(ctx);
  document.getElementById("footer-note").innerHTML =
    `${esc(site.name)} \u00b7 ${esc(site.tagline)} \u00b7 <a href="${privacyHref()}">${esc(ctx.cur.label("privacy_link"))}</a>`;
  document.getElementById("backbtn").onclick = goBack;
  initBack(store, render);
  await render().finally(booted);
}

start();
