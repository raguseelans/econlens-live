// Movement: the turning globe, smooth scrolling, stories rising into view and the timeline's travelling dot.
// The libraries are fetched after the page is drawn, and not at all for someone who has asked for less motion, so
// every page works without them.

const LIBS = [
  "gsap.min.js",
  "ScrollTrigger.min.js",
  "MotionPathPlugin.min.js",
  "lenis.min.js",
  "three.min.js",
  "vanta.globe.min.js",
];

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let ready = null;
let lenis = null;
let globe = null;
let globeAt = null; // where the globe is drawn and how large, so it can be redrawn in other colours
let effects = null; // the current page's animations, undone together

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
    .then(() => {
      window.gsap.registerPlugin(window.ScrollTrigger, window.MotionPathPlugin);
      lenis = new window.Lenis({ autoRaf: true, allowNestedScroll: true });
      lenis.on("scroll", window.ScrollTrigger.update);
      return true;
    })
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

// A new page: the globe and the last page's animations are thrown away.
export function leavePage() {
  globe?.destroy();
  globe = globeAt = null;
  effects?.revert();
  effects = null;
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
  if (lenis) lenis.scrollTo(y);
  else window.scrollTo(0, y);
}

// After the page itself has jumped somewhere: hold still for a moment, so that the rest of one swipe or wheel turn
// does not carry on through the next part.
export function holdScroll(ms) {
  if (!lenis) return;
  lenis.resize();
  lenis.scrollTo(window.scrollY, { immediate: true, force: true });
  lenis.stop();
  setTimeout(() => lenis.start(), ms);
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

// The stories rise into view; on the timeline a dot travels down a curved line as you scroll.
export async function animateHome(cards, timeline) {
  if (!(await libraries()) || (timeline && !timeline.isConnected)) return;
  effects?.revert();
  const { gsap } = window;
  effects = gsap.context(() => {
    cards.forEach((card) =>
      gsap.from(card, {
        y: 36,
        opacity: 0,
        duration: 0.55,
        clearProps: "all",
        scrollTrigger: { trigger: card, start: "top 92%" },
      }),
    );
    const path = timeline?.querySelector("path");
    const dot = timeline?.querySelector(".tl-dot");
    if (!path || !dot) return;
    const height = timeline.offsetHeight;
    const parts = Math.max(1, Math.ceil(height / 300));
    const step = height / parts;
    let d = "M24 0";
    for (let i = 0; i < parts; i++)
      d += ` C54 ${(i + 0.25) * step} -6 ${(i + 0.75) * step} 24 ${(i + 1) * step}`;
    path.setAttribute("d", d);
    dot.hidden = false;
    gsap.to(dot, {
      ease: "none",
      motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
      scrollTrigger: {
        trigger: timeline,
        start: "top center",
        end: "bottom center",
        scrub: true,
      },
    });
  });
  window.ScrollTrigger.refresh();
}
