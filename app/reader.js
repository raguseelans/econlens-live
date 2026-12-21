// Reading an article: each contents link fills as its section is scrolled through, and reaching the end of a
// section folds it away and opens the next. Scrolling back above a section reopens the one before.
import { holdScroll, zoomIn } from "./motion.js";

let stop = null;
const PAUSE = 700; // after a section opens, scrolling is not counted for this long (ms)

export function readSections(app) {
  if (stop) stop();
  const sections = [...app.querySelectorAll("section.folded")];
  const links = sections.map((s) => app.querySelector(`nav.toc a[data-scroll="${s.id}"]`));
  const read = sections.map(() => 0);
  let locked = 0;
  let frame = 0;

  const button = (i) => sections[i].querySelector(":scope > h2 > .foldbtn");
  const openAt = () => sections.findIndex((s) => s.classList.contains("opened"));
  // where an open section's top rests on screen, how far it has moved past that, and how far it has to go
  const measure = (i) => {
    const rest = parseFloat(getComputedStyle(sections[i]).scrollMarginTop) || 0;
    const moved = rest - sections[i].getBoundingClientRect().top;
    return { moved, length: Math.max(1, sections[i].offsetHeight + rest - window.innerHeight) };
  };

  const fill = () => {
    const i = openAt();
    if (i >= 0) {
      const { moved, length } = measure(i);
      read[i] = Math.max(0, Math.min(1, moved / length));
    }
    links.forEach((l, n) => l && l.style.setProperty("--read", read[n]));
  };

  const update = () => {
    frame = 0;
    const i = openAt();
    const typing =
      app.contains(document.activeElement) &&
      /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement.tagName);
    // someone typing an answer is never moved on, even when a phone keyboard shortens the screen
    if (i >= 0 && !typing && performance.now() > locked) {
      const { moved, length } = measure(i);
      if (moved >= length - 2 && i < sections.length - 1) {
        read[i] = 1;
        button(i + 1).click();
        fill();
        return;
      }
      if (moved < -40 && i > 0) {
        button(i - 1).click();
        window.scrollBy({ top: 0.8 * measure(i - 1).length, behavior: "instant" });
      }
    }
    fill();
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  // a section was opened or closed, by a tap, a link or the reader itself
  const changed = () => {
    locked = performance.now() + PAUSE;
    const i = openAt();
    if (i >= 0) zoomIn(sections[i].querySelector(":scope > .foldbody"));
    queueMicrotask(() => holdScroll(450));
    fill();
  };

  window.addEventListener("scroll", soon, { passive: true });
  app.addEventListener("foldchange", changed);
  const sizes = "ResizeObserver" in window ? new ResizeObserver(fill) : null;
  sections.forEach((s) => sizes && sizes.observe(s));
  stop = () => {
    window.removeEventListener("scroll", soon);
    app.removeEventListener("foldchange", changed);
    if (sizes) sizes.disconnect();
    if (frame) cancelAnimationFrame(frame);
    stop = null;
  };
  fill();
}
