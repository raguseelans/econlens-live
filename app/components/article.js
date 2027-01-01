// Builds an article page from the block list. It contains no article content of its own.
import { BLOCKS } from "../blocks/index.js";
import { heroHtml, aboutHtml, mountHero } from "./hero.js";
import { drawGlobe } from "../motion.js";
import { countAction } from "../analytics.js";
import { readSections } from "../reader.js";
import { articleHref, homeHref } from "../router.js";
import { esc, jumpToSection } from "../util.js";

let stopSpy = null;
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;

const firstSentence = (text = "") => (text.trim().match(/^.*?[.?!](?=\s|$)/) || [text.trim()])[0];

// The first three names in a section, then how many more there are.
function someOf(body, selector, ctx) {
  const all = [...body.querySelectorAll(selector)].map((el) =>
    (el.firstChild || el).textContent.trim(),
  );
  if (all.length <= 3) return all.join(", ");
  return ctx.cur.label("teaser_more", { list: all.slice(0, 3).join(", "), n: all.length - 3 });
}

// The one sentence that shows under a heading when you hover over it.
const TEASERS = {
  summary: (body) => firstSentence(body.querySelector(":scope > p")?.textContent),
  data: (body) => body.querySelector("h3")?.textContent || "",
  theory: (body, ctx) => someOf(body, ".tiles li", ctx),
  terms: (body, ctx) => someOf(body, "dt", ctx),
  practice: (body, ctx) => ctx.cur.label("teaser_practice"),
  discuss: (body) => firstSentence(body.querySelector(".discuss")?.textContent),
  related: (body, ctx) => someOf(body, "ul.related a", ctx),
};

// Every section is a heading you tap to open and tap again to close: all start closed, and opening one leaves the
// others as they are. The text is all still there (and prints open). A link to a section, or a pill in the contents
// bar, opens it.
function foldSections(app, art, ctx, parts) {
  const folds = [];
  parts.forEach(({ b }) => {
    const sec = b.fold && app.querySelector(`#sec-${b.id}`);
    const h2 = sec && sec.querySelector(":scope > h2");
    if (!h2) return;
    const body = document.createElement("div");
    body.className = "foldbody";
    body.id = `fold-${b.id}`;
    body.hidden = true;
    while (h2.nextSibling) body.append(h2.nextSibling);
    sec.append(body);
    const meta = b.foldMeta
      ? b.foldMeta(art, ctx)
      : ctx.cur.label("fold_read", { n: Math.max(1, Math.ceil(words(body.textContent) / 200)) });
    const title = h2.textContent;
    h2.innerHTML =
      '<button type="button" class="foldbtn" aria-expanded="false"><span class="fx"><span class="ft"></span>' +
      '<span class="fp" aria-hidden="true"><span></span></span></span><span class="fm"></span></button>';
    const btn = h2.firstChild;
    btn.setAttribute("aria-controls", body.id);
    btn.querySelector(".ft").textContent = title;
    btn.querySelector(".fp > span").textContent = TEASERS[b.id]?.(body, ctx) || "";
    const f = { sec, body, btn };
    f.set = (open) => {
      body.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".fm").textContent =
        `${meta} \u00b7 ${ctx.cur.label(open ? "fold_hide" : "fold_show")}`;
      sec.classList.toggle("opened", open);
    };
    btn.onclick = () => {
      f.set(body.hidden);
      if (!body.hidden) countAction(`section/${sec.id.replace("sec-", "")}/${art.id}`);
      app.dispatchEvent(new Event("foldchange"));
    };
    sec.classList.add("folded");
    folds.push(f);
    f.set(false);
  });
  folds.forEach((f, i) => addFoot(f, folds[i + 1], ctx));
}

// The end of an open section on a phone: close it from here, or go on to the next one.
function addFoot(f, next, ctx) {
  const foot = document.createElement("div");
  foot.className = "secfoot no-print";
  const button = (text, act) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = act;
    foot.append(b);
  };
  button(ctx.cur.label("section_close"), () => {
    f.btn.click();
    // the heading may be far above by now: bring it back so you keep your place
    if (f.sec.getBoundingClientRect().top < 0) f.sec.scrollIntoView();
    f.btn.focus({ preventScroll: true });
  });
  if (next)
    button(
      ctx.cur.label("section_next", { title: next.btn.querySelector(".ft").textContent }),
      () => {
        if (next.body.hidden) next.btn.click();
        next.sec.scrollIntoView();
        next.btn.focus({ preventScroll: true });
      },
    );
  f.body.append(foot);
}

// The contents list marks the open section you are in. reader.js fills each entry as its section is read.
function watchSections(app) {
  if (stopSpy) stopSpy();
  const links = [...app.querySelectorAll("nav.toc a[data-scroll]")];
  if (!links.length) return;
  const secs = links.map((l) => document.getElementById(l.dataset.scroll));
  let frame = 0;
  const update = () => {
    frame = 0;
    // of the open sections, the last whose heading has reached the top of the screen
    const open = secs
      .map((el, i) => (el && el.classList.contains("opened") ? i : -1))
      .filter((i) => i >= 0);
    const cur = open.reduce(
      (at, i) => (secs[i].getBoundingClientRect().top <= 180 ? i : at),
      open.length ? open[0] : -1,
    );
    links.forEach((l, i) => {
      const on = i === cur;
      l.classList.toggle("active", on);
      // On a phone the contents bar scrolls sideways: keep the current section's pill in view.
      const bar = l.parentElement;
      if (on && bar.scrollWidth > bar.clientWidth)
        bar.scrollTo({ left: l.offsetLeft - (bar.clientWidth - l.offsetWidth) / 2 });
    });
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", soon, { passive: true });
  window.addEventListener("resize", soon);
  app.addEventListener("foldchange", soon);
  stopSpy = () => {
    window.removeEventListener("scroll", soon);
    window.removeEventListener("resize", soon);
    app.removeEventListener("foldchange", soon);
    if (frame) cancelAnimationFrame(frame);
  };
  update();
}

export async function renderArticle(ctx, id) {
  const app = document.getElementById("app");
  let art;
  try {
    art = await ctx.store.loadArticle(id);
  } catch (e) {
    document.body.dataset.colour = "";
    ctx.renderTeacherBar(null);
    app.innerHTML =
      '<div class="dash" style="padding-top:0"><p class="empty">That article could not be found. It may not be published yet. <a href="' +
      homeHref() +
      '">Back to all articles</a></p></div>';
    return;
  }
  const theme = art.mapping ? ctx.cur.themeOf(art.mapping.primary) : null;
  document.body.dataset.colour = theme ? theme.colour_key : "";
  ctx.renderTeacherBar(art);

  const parts = BLOCKS.map((b) => ({ b, html: b.render(art, ctx) })).filter((p) => p.html);
  // the topic chips open the first section
  const about = aboutHtml(art, ctx);
  if (about && parts.length) parts[0].html = parts[0].html.replace("</h2>", () => "</h2>" + about);
  app.innerHTML =
    '<div class="layout"><main>' +
    heroHtml(art, ctx) +
    '<nav class="toc no-print" aria-label="Contents"><a class="back" href="' +
    homeHref() +
    '">&larr; All articles</a><p>On this page</p>' +
    parts
      .map(
        (p) =>
          `<a href="${articleHref(art.id, "sec-" + p.b.id)}" data-scroll="sec-${p.b.id}">${esc(ctx.cur.label(p.b.navKey))}</a>`,
      )
      .join("") +
    "</nav>" +
    parts.map((p) => p.html).join("") +
    "</main></div>";

  app.querySelectorAll("nav.toc a[data-scroll]").forEach((l) => {
    // A real link, so it can be copied and a reload returns to the section. It replaces the address rather than
    // adding a step, so that Back leaves the article instead of walking through its sections.
    l.onclick = (e) => {
      e.preventDefault();
      // An article's own page keeps its address and adds the section.
      const own = location.pathname.startsWith("/a/");
      history.replaceState(
        history.state,
        "",
        own ? "#" + l.dataset.scroll : l.getAttribute("href"),
      );
      jumpToSection(l.dataset.scroll);
    };
  });
  document.getElementById("printbtn").onclick = () => window.print();
  foldSections(app, art, ctx, parts);
  mountHero(app, art, ctx);
  const full = app.querySelector("header.hero a.btn.primary");
  if (full) full.addEventListener("click", () => countAction(`read-full/${art.id}`));
  watchSections(app);
  parts.forEach((p) => p.b.mount && p.b.mount(app, art, ctx));
  readSections(app);
  drawGlobe(app.querySelector("header.hero .vbg"), { size: 1 });
  document.title = [art.meta.headline, art.meta.search_term, ctx.cur.config.site.name]
    .filter(Boolean)
    .join(" | ");
}
