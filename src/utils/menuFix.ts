// fixes the ⋮ menu on class/group cards getting cut off or hiding under other cards.
// something in each card clips anything that spills out, and newer schoolbox cards are sealed
// components (shadow dom) that normal css can't reach. so when you click we follow the click's real
// path (into those components too) and stop each step from clipping. this took like 6 attempts

const CARD = ".v-card, .card, .information-list > li, .v-card-list > *, article";
// menu buttons (the ⋮ and friends). normal links (files, pages) get left alone
const CLICKABLE = "a, button, [role='button'], sbx-button, [class*='sbx-button']";
const isRealLink = (el: HTMLElement) => {
  if (el.tagName !== "A") return false;
  const href = el.getAttribute("href")?.trim() ?? "";
  return href !== "" && href !== "#" && !href.toLowerCase().startsWith("javascript");
};
// the page's main structure, DO NOT touch these. #container is what smooth sections scrolls in,
// unclipping it kills scrolling and jumps you to the top (aka the download bug. never again)
const STRUCTURE =
  "html, body, .off-canvas-wrap, .inner-wrap, section.main, #container, #content, #component-layout, #left-menu, #hybrid-bar, #header, #footer";
const MAX_STEPS = 14;
const MARK = "data-stylebox-unclipped";

let lifted: HTMLElement[] = [];
const touched = new Set<HTMLElement>();

function unclipElement(el: HTMLElement) {
  const style = getComputedStyle(el);
  if (style.overflowX !== "visible" || style.overflowY !== "visible") {
    el.style.setProperty("overflow", "visible", "important");
    el.setAttribute(MARK, "");
    touched.add(el);
  }
}

function lift(card: HTMLElement) {
  if (getComputedStyle(card).position === "static") card.style.position = "relative";
  card.style.setProperty("z-index", "30", "important");
  lifted.push(card);
}

function dropLifted() {
  lifted.forEach((el) => el.style.removeProperty("z-index"));
  lifted = [];
}

const parentOf = (el: HTMLElement): HTMLElement | null => {
  if (el.parentElement) return el.parentElement;
  const root = el.getRootNode();
  return root instanceof ShadowRoot && root.host instanceof HTMLElement ? root.host : null;
};

// the outer tile in the grid: a tall element with at least one look-alike sibling.
// its z-index decides if the menu shows above the next row or not
function findTile(path: HTMLElement[], from: number): HTMLElement | null {
  for (let i = from; i < path.length; i++) {
    const el = path[i]!;
    if (el.matches(STRUCTURE)) break;
    const parent = parentOf(el);
    if (!parent || el.offsetHeight < 100 || !el.className) continue;
    const twins = Array.from(parent.children).filter(
      (c) => c !== el && c.tagName === el.tagName && c.className === el.className,
    );
    if (twins.length > 0) return el;
  }
  return null;
}

function onClick(e: MouseEvent) {
  // composedPath() goes inside shadow roots, e.target doesn't
  const path = e.composedPath().filter((n): n is HTMLElement => n instanceof HTMLElement);

  const triggerIndex = path.findIndex((el) => el.matches(CLICKABLE));
  if (triggerIndex === -1 || isRealLink(path[triggerIndex]!)) return;
  // stop before the page's main structure
  const structureIndex = path.findIndex((el, i) => i > triggerIndex && el.matches(STRUCTURE));
  const limit = structureIndex === -1 ? path.length : structureIndex;

  // the card = first matching thing above what you clicked
  let cardIndex = path.findIndex((el, i) => i > triggerIndex && i < limit && el.matches(CARD));
  if (cardIndex === -1) {
    // don't recognise the card? only do stuff if it's obviously an actions button
    const trigger = path[triggerIndex]!;
    const label = `${trigger.getAttribute("title") ?? ""} ${trigger.getAttribute("aria-label") ?? ""}`.toLowerCase();
    if (!label.includes("action")) return;
    cardIndex = Math.min(limit - 1, triggerIndex + MAX_STEPS);
  }

  if (cardIndex <= triggerIndex) return;
  const steps = path.slice(triggerIndex, cardIndex + 1).filter((el) => !el.matches(STRUCTURE));
  if (!steps.length) return;
  steps.forEach(unclipElement);

  const card = steps[steps.length - 1]!;
  dropLifted();
  lift(card);

  // lift the whole tile and unclip everything between the card and the tile
  const tile = findTile(path, triggerIndex);
  if (tile && tile !== card && path.indexOf(tile) < limit) {
    const tileIndex = path.indexOf(tile);
    path.slice(cardIndex, tileIndex + 1).filter((el) => !el.matches(STRUCTURE)).forEach(unclipElement);
    lift(tile);
  }

  // the component's host needs lifting too or it's still under the next row
  const root = card.getRootNode();
  if (root instanceof ShadowRoot && root.host instanceof HTMLElement && !root.host.matches(STRUCTURE)) lift(root.host);

  // menu might show up a tick after the click, so unclip its parents once it's there
  requestAnimationFrame(() => {
    const scope: ParentNode = card.shadowRoot ?? card;
    for (const menu of scope.querySelectorAll<HTMLElement>("nav, ul, [role='menu']")) {
      if (!menu.offsetParent) continue;
      let el: HTMLElement | null = menu;
      while (el && el !== card) {
        unclipElement(el);
        el = el.parentElement;
      }
    }
  });
}

export function enableMenuFix() {
  document.addEventListener("click", onClick, true);
}

export function disableMenuFix() {
  document.removeEventListener("click", onClick, true);
  for (const el of touched) {
    el.style.removeProperty("overflow");
    el.removeAttribute(MARK);
  }
  touched.clear();
  dropLifted();
}
