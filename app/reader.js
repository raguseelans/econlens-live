// Reading an article: each contents link fills as its section is read. On a wide screen the next section also opens
// by itself as you scroll down to it. Nothing closes or jumps on its own; on a phone nothing opens on its own either.

// the width at which the headline panel sits beside the sections
const wideScreen = window.matchMedia("(min-width: 900px)");
// how far down the screen a closed heading has to come before it opens
const OPEN_AT = 0.85;

let stop = null;

export function readSections(app) {
  if (stop) stop();
  const sections = [...app.querySelectorAll("section.folded")];
  const links = sections.map((s) => app.querySelector(`nav.toc a[data-scroll="${s.id}"]`));
  const read = sections.map(() => 0);
  // a section that has been open once is left as you leave it
  const been = new Set();
  let last = window.scrollY;
  let frame = 0;

  const isOpen = (s) => s.classList.contains("opened");

  const update = () => {
    frame = 0;
    const down = window.scrollY > last;
    last = window.scrollY;
    sections.forEach((s) => isOpen(s) && been.add(s));
    if (down && wideScreen.matches) {
      // one at a time: the first closed section that follows an open one
      const next = sections.find((s, i) => i && !been.has(s) && isOpen(sections[i - 1]));
      if (next && next.getBoundingClientRect().top < window.innerHeight * OPEN_AT)
        next.querySelector(":scope > h2 > .foldbtn").click();
    }
    fill();
  };
  // any number of sections may be open: each fills as its end comes up the screen
  const fill = () => {
    sections.forEach((s, i) => {
      if (!isOpen(s) || window.scrollY <= 4) return;
      const box = s.getBoundingClientRect();
      const seen = (window.innerHeight - 60 - box.top) / Math.max(1, box.height);
      read[i] = Math.max(read[i], Math.min(1, Math.max(0, seen)));
      if (links[i]) links[i].style.setProperty("--read", read[i]);
    });
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const changed = () => sections.forEach((s) => isOpen(s) && been.add(s));

  window.addEventListener("scroll", soon, { passive: true });
  app.addEventListener("foldchange", changed);
  stop = () => {
    window.removeEventListener("scroll", soon);
    app.removeEventListener("foldchange", changed);
    if (frame) cancelAnimationFrame(frame);
    stop = null;
  };
}
