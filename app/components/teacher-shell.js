// The frame around each teacher page. Their menu is the bar across the top (see sitenav.js).
export function teacherShell(app, className, html) {
  app.innerHTML = `<div class="tshell"><div class="${className}">${html}</div></div>`;
}
