// Moving between pages: every page opens at its top, and going back returns you to where you were, with the same
// theme or search showing.
import { currentRoute, homeHref } from "./router.js";

const NONE = { q: "", theme: "", source: "", status: "", topic: "" };
const places = new Map(); // history step -> { y, filters }
let step = 0;
let store = null;
let render = null;

const jump = (y) => window.scrollTo({ top: y, behavior: "instant" });
const remember = () => places.set(step, { y: window.scrollY, filters: { ...store.state.filters } });

export function initBack(ctxStore, draw) {
  store = ctxStore;
  render = draw;
  history.scrollRestoration = "manual";
  step = history.state?.step ?? 0;
  history.replaceState({ step }, "");
  // before a click changes anything, note where we are
  document.addEventListener("click", remember, true);
  window.addEventListener("popstate", async () => {
    const seen = history.state?.step;
    if (seen === undefined) {
      // a link to somewhere new
      step += 1;
      history.replaceState({ step }, "");
      places.delete(step);
    } else {
      remember();
      step = seen;
    }
    const place = seen === undefined ? null : places.get(step);
    if (place) store.state.filters = { ...place.filters };
    await render();
    if (place) jump(place.y);
    else if (!currentRoute().sec) jump(0); // a section link scrolls to its section instead
  });
}

// A new view on the same address, such as choosing a theme on the home page: Back returns from it.
export function newPlace() {
  step += 1;
  history.pushState({ step }, "");
  places.delete(step);
}

// The previous page, or the home page for someone who arrived by a shared link.
export async function goBack() {
  if (step > 0) return history.back();
  store.state.filters = { ...NONE };
  if (currentRoute().name !== "home") location.hash = homeHref();
  else {
    await render(true);
    jump(0);
  }
}
