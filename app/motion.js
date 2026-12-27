// Movement: the turning globe, and the small zoom as a section opens. Scrolling is the browser's own.
// The libraries are fetched after the page is drawn, and not at all for someone who has asked for less motion, so
// every page works without them.

const LIBS = ["gsap.min.js", "three.min.js", "vanta.globe.min.js"];

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let ready = null;
let globe = null;
let globeAt = null; // where the globe is drawn and how large, so it can be redrawn in other colours

const script = (name) =>
  new Promise((done, fail) => {
    const el = document.createElement("script");
    el.src = "vendor/" + name;
    el.async = false;
    el.onload = done;
    el.onerror = fail;
    document.head.append(el);
  });

// Resolves to true once the libraries are in, or false if there is to be no movement.
function libraries() {
  if (still()) return Promise.resolve(false);
  ready ||= Promise.all(LIBS.map(script))
    .then(() => true)
    .catch(() => false);
  return ready;
}

export function initMotion() {
  const bar = document.getElementById("progress");
  const progress = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.scale = `${Math.min(1, window.scrollY / Math.max(1, room))} 1`;
    const top = document.querySelector(".topbar");
    document.body.classList.toggle("pinned", top.getBoundingClientRect().top <= 1);
  };
  window.addEventListener("scroll", progress, { passive: true });
  window.addEventListener(
    "modechange",
    () => globeAt && drawGlobe(globeAt.el, { ...globeAt, repaint: true }),
  );
  libraries();
}

// A new page: the last globe is thrown away.
export function leavePage() {
  globe?.destroy();
  globe = globeAt = null;
}

export async function drawGlobe(el, options) {
  if (!el || (globe && globeAt?.el === el && !options.repaint)) return;
  const at = { el, size: options.size };
  globeAt = at;
  if (!(await libraries()) || globeAt !== at || !el.isConnected) return;
  const css = getComputedStyle(el);
  const colour = (name) => parseInt(css.getPropertyValue(name).trim().slice(1), 16);
  globe?.destroy();
  globe = null;
  try {
    globe = window.VANTA.GLOBE({
      el,
      THREE: window.THREE,
      color: colour("--rust"),
      color2: colour("--globe2"),
      backgroundColor: colour("--bg"),
      size: options.size,
    });
  } catch (e) {
    /* no WebGL: the plain page colour shows instead */
  }
}

export function scrollToEl(el) {
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const bar = document.querySelector(".topbar");
  const y = Math.max(0, top - (bar ? bar.offsetHeight : 0));
  window.scrollTo({ top: y, behavior: "instant" });
}

// After the page itself has jumped somewhere: ignore the mouse wheel and trackpad for a moment, so that the rest of
// one swipe does not carry on through the next part.
let release = 0;
const hold = (e) => e.preventDefault();
export function holdScroll(ms) {
  clearTimeout(release);
  window.addEventListener("wheel", hold, { passive: false });
  release = setTimeout(() => window.removeEventListener("wheel", hold), ms);
}

export function zoomIn(el) {
  if (!still() && window.gsap)
    window.gsap.from(el, {
      scale: 0.92,
      opacity: 0,
      transformOrigin: "50% 0",
      duration: 0.45,
      ease: "power3.out",
      clearProps: "all",
    });
}
