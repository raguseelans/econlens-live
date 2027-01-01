// The top of an article: label, chips, headline, source, banner and the link to the original.
import { esc, has, safeUrl, fmtDate } from "../util.js";

export function heroHtml(art, ctx) {
  const cur = ctx.cur,
    m = art.mapping,
    meta = art.meta;
  const theme = m ? cur.themeOf(m.primary) : null;
  const status = art.state && art.state.status;
  const link = safeUrl(meta.url);
  // Mapping confidence and review status are for teachers. Students get the topic chips and one quiet line.
  const teacher = ctx.isTeacher();

  let intro = "";
  if (!art.relevance.relevant)
    intro += `<p><b>${esc(cur.label("not_relevant_note"))}</b> ${esc(art.relevance.reason)}</p>`;

  const site = cur.config.site;
  const quietReview = status === "approved" && !teacher; // students see no review note at all
  let banner = quietReview
    ? ""
    : status === "approved"
      ? `<p class="banner reviewed">${esc(site.banner_reviewed)}</p>`
      : `<p class="banner">${esc(site.banner_unreviewed)}</p>`;
  if (!link && ctx.isTeacher())
    banner +=
      '<p class="banner warn">There is no link to the original article. Students need one before this is published.</p>';

  // The opening panel holds the headline, over the globe. The topic chips open the first section instead
  // (see aboutHtml).
  return (
    '<header class="hero"><div class="vbg no-print"></div><div class="hero-in">' +
    (theme
      ? `<p class="eyebrow">${esc(theme.label)} &middot; ${esc(cur.topicTitle(m.primary))}</p>`
      : "") +
    `<h1>${esc(meta.headline)}</h1>` +
    `<p class="meta">${esc(cur.label("source_line", { source: meta.source, date: fmtDate(meta.published) }))}${status === "approved" ? ` ${esc(cur.label("reviewed"))}.` : ""}</p>` +
    (meta.source_headline
      ? `<p class="meta">${esc(cur.label("original_headline", { headline: meta.source_headline }))}</p>`
      : "") +
    `${intro}${banner}` +
    '<div class="toolbar no-print">' +
    (link
      ? `<a class="btn primary" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(cur.label("read_full"))} &#8599;</a>`
      : "") +
    '<button type="button" class="btn" id="printbtn">' +
    esc(cur.label("print_pdf")) +
    "</button></div>" +
    (link
      ? `<p class="print-link note" style="margin-top:.6rem">${esc(cur.label("read_full"))}: ${esc(link)}</p>`
      : "") +
    "</div></header>"
  );
}

export function aboutHtml(art, ctx) {
  const cur = ctx.cur,
    m = art.mapping;
  if (!m) return "";
  let chips = "";
  [m.primary, ...(m.secondary || [])].forEach((c, i) => {
    const label = esc(cur.topicTitle(c)),
      cls = "chip" + (i === 0 ? " primary" : "");
    // A topic with tagged points becomes a button that shows them; one without stays plain.
    chips += cur.pointsOf(c, m.points || []).length
      ? `<button type="button" class="${cls} has-pts" data-topic="${esc(c)}" aria-expanded="false" title="${esc(cur.config.site.points_hint)}">${label}</button>`
      : `<span class="${cls}">${label}</span>`;
  });
  const teacher = ctx.isTeacher();
  const status = art.state && art.state.status;
  if (teacher && has(m.confidence_band)) {
    const n = typeof m.confidence === "number" ? ` (${Math.round(m.confidence * 100)}%)` : ""; // numeric score exists only in teacher files
    chips += `<span class="chip">${esc(cur.label("mapping_confidence", { band: m.confidence_band }))}${esc(n)}</span>`;
  }
  if (teacher && status)
    chips += `<span class="status ${esc(status)}" style="margin-left:0">${esc(cur.status(status).label)}</span>`;
  return `<div class="about"><div class="chips">${chips}</div><ul class="ptlist" hidden></ul></div>`;
}

// Chips with points: press one to list that topic's points under the chips; press it again to close.
export function mountHero(app, art, ctx) {
  const box = app.querySelector(".ptlist");
  const chips = [...app.querySelectorAll(".chip.has-pts")];
  if (!box) return;
  chips.forEach((chip) => {
    chip.onclick = () => {
      const open = chip.getAttribute("aria-expanded") === "true";
      chips.forEach((c) => c.setAttribute("aria-expanded", "false"));
      if (open) {
        box.hidden = true;
        return;
      }
      chip.setAttribute("aria-expanded", "true");
      box.innerHTML = ctx.cur
        .pointsOf(chip.dataset.topic, art.mapping.points)
        .map((p) => `<li>${esc(p.display)}</li>`)
        .join("");
      box.hidden = false;
    };
  });
}
