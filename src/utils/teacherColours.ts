// teacher notes sometimes colour stuff with a class instead of an inline colour (eg for my school we had a blue
// "year 12 launch week" ribbon that went black). css can't see those, so the theme repainted them.
// so we check what's actually on screen and tag anything in teacher content with its own colour or
// image, and the theme leaves it alone. if this doesn't work im donating it to my friend :) 
 
// man i really need to stop being so personal with these comments...

const ATTR = "data-sbp-box";
const SCOPE = "article, .ck-content";
const SKIP = new Set(["TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TD", "TH", "COLGROUP", "COL", "BR", "IMG", "SVG"]);

let observer: MutationObserver | null = null;
let queued = false;

const LIGHT = "data-sbp-light-box";

// "box" = has its own bg image or a bg colour that isn't (near) white
// ("light" = that colour's pale so the text needs to be dark)
function classify(el: Element): "box" | "light" | null {
  const cs = getComputedStyle(el);
  if (cs.backgroundImage && cs.backgroundImage !== "none") return "box";
  const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1]!.split(",").map((v) => parseFloat(v));
  if (a < 0.05) return null;
  // white-ish counts as plain, the theme deals with that
  if (r! > 240 && g! > 240 && b! > 240) return null;
  const luminance = (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255;
  // pale box where the text colour is just inherited (teacher didn't set one)
  const inherited = el.parentElement && getComputedStyle(el.parentElement).color === cs.color;
  return luminance > 0.6 && inherited ? "light" : "box";
}

function scan() {
  queued = false;
  for (const area of document.querySelectorAll(SCOPE)) {
    for (const el of area.querySelectorAll<HTMLElement>("*")) {
      if (SKIP.has(el.tagName) || el.hasAttribute(ATTR)) continue;
      const kind = classify(el);
      if (!kind) continue;
      el.setAttribute(ATTR, "");
      if (kind === "light") el.setAttribute(LIGHT, "");
    }
  }
}

const queueScan = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(scan);
};

export function watchTeacherColours() {
  if (observer) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", queueScan, { once: true });
  else queueScan();
  window.addEventListener("load", queueScan, { once: true });
  // schoolbox loads some bits after the page, check those too
  observer = new MutationObserver((mutations) => {
    // only rescan when teacher content changes, not every time the clock ticks
    const relevant = mutations.some((m) =>
      Array.from(m.addedNodes).some(
        (n) => n instanceof Element && (!!n.closest(SCOPE) || !!n.querySelector(SCOPE)),
      ),
    );
    if (relevant) queueScan();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

export function stopTeacherColours() {
  observer?.disconnect();
  observer = null;
  document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
    el.removeAttribute(ATTR);
    el.removeAttribute(LIGHT);
  });
}
