// Reading an article: each contents link fills as its open section comes up the screen. Nothing opens, closes or
// moves on its own.
let stop = null;

export function readSections(app) {
  if (stop) stop();
  const sections = [...app.querySelectorAll("section.folded")];
  const links = sections.map((s) => app.querySelector(`nav.toc a[data-scroll="${s.id}"]`));
  const read = sections.map(() => 0);
  let frame = 0;

  const fill = () => {
    frame = 0;
    sections.forEach((s, i) => {
      if (!s.classList.contains("opened") || window.scrollY <= 4) return;
      const box = s.getBoundingClientRect();
      const seen = (window.innerHeight - 60 - box.top) / Math.max(1, box.height);
      read[i] = Math.max(read[i], Math.min(1, Math.max(0, seen)));
      if (links[i]) links[i].style.setProperty("--read", read[i]);
    });
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(fill);
  };

  window.addEventListener("scroll", soon, { passive: true });
  app.addEventListener("foldchange", soon);
  stop = () => {
    window.removeEventListener("scroll", soon);
    app.removeEventListener("foldchange", soon);
    if (frame) cancelAnimationFrame(frame);
    stop = null;
  };
}
