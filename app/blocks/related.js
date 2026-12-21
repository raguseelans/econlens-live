// More articles that share a topic with this one, and a way to see everything on its main topic.
import { esc, fmtDate } from "../util.js";
import { articleHref, homeHref } from "../router.js";

export default {
  fold: true,
  id: "related",
  navKey: "nav_related",
  render(art, ctx) {
    const m = art.mapping;
    if (!m) return "";
    const cur = ctx.cur,
      codes = new Set([m.primary, ...(m.secondary || [])]);
    const shared = (e) => [e.primary, ...(e.secondary || [])].filter((c) => codes.has(c)).length;
    const list = ctx.store
      .entries()
      .filter((e) => e.id !== art.id && e.relevant && shared(e))
      .sort((a, b) => shared(b) - shared(a) || (b.published || "").localeCompare(a.published || ""))
      .slice(0, 3);
    if (!list.length) return "";
    return (
      `<section id="sec-related"><h2>${esc(cur.label("related_heading"))}</h2><ul class="related">` +
      list
        .map(
          (e) =>
            `<li><span class="tag">${esc(cur.topicTitle(e.primary))}</span>` +
            `<a href="${articleHref(e.id)}">${esc(e.headline)}</a>` +
            `<span class="meta">${esc(e.source)} &middot; ${esc(fmtDate(e.published))}</span>` +
            (e.summary ? `<span class="more"><span>${esc(e.summary)}</span></span>` : "") +
            "</li>",
        )
        .join("") +
      "</ul>" +
      `<p><a class="reltopic" href="${homeHref()}" data-topic="${esc(m.primary)}">${esc(cur.label("related_browse"))}</a></p></section>`
    );
  },

  mount(root, art, ctx) {
    const a = root.querySelector("a.reltopic");
    if (a) a.onclick = () => ctx.store.setFilter("topic", a.dataset.topic);
  },
};
