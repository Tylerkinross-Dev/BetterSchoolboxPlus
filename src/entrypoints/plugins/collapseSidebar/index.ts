import { injectInlineStyles, uninjectInlineStyles } from "@/utils";
import { Plugin } from "@/utils/plugin";
import type { Toggle } from "@/utils/storage";
import type { StorageState } from "@/utils/storage/state.svelte";

const ID = "collapseSidebar";
const PLUGIN_ID = `plugin-${ID}`;

export type Settings = {
  startCollapsed: StorageState<Toggle>;
  showEditPencils: StorageState<Toggle>;
  // heading name -> folded or not
  sections: StorageState<{ collapsed: Record<string, boolean> }>;
};

interface Section {
  name: string;
  heading: HTMLElement;
  chevron: HTMLButtonElement;
  body: HTMLElement[];
}

let sections: Section[] = [];
let controller: AbortController | null = null;
let resizeObserver: ResizeObserver | null = null;

const A = "var(--ctp-accent, 140, 45%, 55%)";
const DURATION = 260;
const EASING = "cubic-bezier(.2, .8, .2, 1)";

const baseStyles = `
.sb-collapsible { display: flex !important; align-items: center; gap: .5rem; }
/* headings that are links (like my groups) stop right before the arrow */
.sb-collapsible > :not(.sb-chevron):not(.sb-edit-icon) {
  flex: 1 1 auto; min-width: 0; width: auto !important; max-width: none !important; margin-right: 0 !important;
}
.sb-collapsible > a:not(.sb-chevron) { border-radius: 8px; }
.sb-chevron {
  all: unset; box-sizing: border-box; flex-shrink: 0; margin-left: auto; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px;
  border-radius: 999px; color: hsl(${A}); background: hsla(${A}, .15);
  margin-right: var(--sb-shift, 0px);
  transform: rotate(0deg);
  transition: transform ${DURATION}ms ${EASING}, background-color .2s ease;
}
.sb-chevron:hover { background: hsla(${A}, .32); }
.sb-chevron:focus-visible { outline: 2px solid hsl(${A}); outline-offset: 2px; }
.sb-chevron svg { width: 14px; height: 14px; pointer-events: none; }
.sb-collapsed .sb-chevron { transform: rotate(-90deg); }
.sb-folded { display: none !important; }
.sb-no-anim .sb-chevron { transition: none !important; }
@media (prefers-reduced-motion: reduce) { .sb-chevron { transition: none !important; } }
`;

// the little pencil edit icons next to my groups / my links
const hidePencilStyles = `#left-menu .sb-edit-icon { display: none !important; }`;

const CHEVRON_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

const plugin = new Plugin<Settings>(
  {
    id: ID,
    name: "Collapsible Sidebar",
    description: "Use the arrow next to a heading in the left menu to fold its section away.",
  },
  true,
  {
    startCollapsed: { toggle: false },
    showEditPencils: { toggle: false },
    sections: { collapsed: {} },
  },
  async (settings) => {
    const startCollapsed = (await settings.startCollapsed.get()).toggle;
    const showPencils = (await settings.showEditPencils.get()).toggle;
    const saved = (await settings.sections.get()).collapsed;

    injectInlineStyles(baseStyles, PLUGIN_ID);
    if (!showPencils) injectInlineStyles(hidePencilStyles, `${PLUGIN_ID}-pencils`);

    controller = new AbortController();
    sections = findSections();

    // apply saved state straight away, no animation on load
    const menu = document.querySelector<HTMLElement>("#left-menu");
    menu?.classList.add("sb-no-anim");
    for (const section of sections) {
      setFolded(section, saved[section.name] ?? startCollapsed, false);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => menu?.classList.remove("sb-no-anim")));

    // line all the arrows up on the right
    if (menu) {
      alignChevrons(menu);
      resizeObserver = new ResizeObserver(() => alignChevrons(menu));
      resizeObserver.observe(menu);
    }

    for (const section of sections) {
      // only the arrow folds. clicking the heading still does what it normally does
      section.chevron.addEventListener(
        "click",
        async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const folded = !section.heading.classList.contains("sb-collapsed");
          setFolded(section, folded, true);

          const current = await settings.sections.get();
          current.collapsed[section.name] = folded;
          await settings.sections.set(current);
        },
        { signal: controller.signal },
      );
    }
  },
  () => {
    controller?.abort();
    controller = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    for (const section of sections) {
      section.heading.classList.remove("sb-collapsible", "sb-collapsed");
      section.heading.querySelectorAll(".sb-edit-icon").forEach((el) => el.classList.remove("sb-edit-icon"));
      section.chevron.remove();
      for (const el of section.body) {
        el.getAnimations().forEach((a) => a.cancel());
        el.classList.remove("sb-folded");
      }
    }
    sections = [];
    uninjectInlineStyles(PLUGIN_ID);
    uninjectInlineStyles(`${PLUGIN_ID}-pencils`);
  },
  ["#left-menu"],
  true,
);

// saving fold state shouldn't redraw the whole menu (this is what made it jumpy before)
plugin.quietSettings = ["sections"];

export default plugin;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// animate the real height so it slides open/shut smoothly. this in theory should be smooth
function setFolded(section: Section, folded: boolean, animate: boolean) {
  section.heading.classList.toggle("sb-collapsed", folded);
  section.chevron.setAttribute("aria-expanded", String(!folded));
  section.chevron.title = folded ? "Show this section" : "Hide this section";

  for (const el of section.body) {
    el.getAnimations().forEach((a) => a.cancel());

    if (!animate || reducedMotion()) {
      el.classList.toggle("sb-folded", folded);
      continue;
    }

    if (folded) {
      const height = el.offsetHeight;
      if (height === 0) {
        el.classList.add("sb-folded");
        continue;
      }
      el.style.overflow = "hidden";
      const anim = el.animate(
        [
          { height: `${height}px`, opacity: 1 },
          { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", marginBottom: "0px" },
        ],
        { duration: DURATION, easing: EASING },
      );
      anim.onfinish = () => {
        el.classList.add("sb-folded");
        el.style.overflow = "";
      };
    } else {
      el.classList.remove("sb-folded");
      const height = el.offsetHeight;
      if (height === 0) continue;
      el.style.overflow = "hidden";
      const anim = el.animate(
        [
          { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", marginBottom: "0px" },
          { height: `${height}px`, opacity: 1 },
        ],
        { duration: DURATION, easing: EASING },
      );
      anim.onfinish = () => (el.style.overflow = "");
    }
  }
}

// put every arrow 14px from the right edge, doesn't matter what's next to it
function alignChevrons(menu: HTMLElement) {
  const menuRect = menu.getBoundingClientRect();
  if (menuRect.width === 0) return; // menu's closed, nothing to do
  const target = menuRect.left + menu.clientWidth - 14;

  for (const { chevron } of sections) {
    chevron.style.setProperty("--sb-shift", "0px");
  }
  for (const { chevron } of sections) {
    const rect = chevron.getBoundingClientRect();
    if (rect.width === 0) continue;
    // negative margin-right moves the arrow right (positive moves it left) and the heading link
    // shrinks to end before it, so the hover areas don't overlap. margins are witchcraft
    chevron.style.setProperty("--sb-shift", `${-(target - rect.right)}px`);
  }
}

// any <li> in the left menu with an <h3> in it is a section heading.
// its contents = a .nav-wrapper inside it, OR the <li>s after it until the next heading
function findSections(): Section[] {
  const menu = document.querySelector("#left-menu");
  if (!menu) return [];

  const isHeading = (li: Element) => li.matches("li[data-sidenav-separator]") || !!li.querySelector(":scope > h3");
  const result: Section[] = [];

  for (const li of menu.querySelectorAll<HTMLElement>("li")) {
    if (!isHeading(li)) continue;
    const h3 = li.querySelector<HTMLElement>(":scope > h3");
    if (!h3) continue;

    let body: HTMLElement[] = [];
    const wrapper = li.querySelector<HTMLElement>(":scope > .nav-wrapper");
    if (wrapper) {
      body = [wrapper];
    } else {
      let next = li.nextElementSibling as HTMLElement | null;
      while (next && !isHeading(next)) {
        body.push(next);
        next = next.nextElementSibling as HTMLElement | null;
      }
    }
    if (body.length === 0) continue;

    // tag icon-only bits (like the pencil) so we can hide them
    for (const child of Array.from(h3.children) as HTMLElement[]) {
      const iconOnly = !child.textContent?.trim() && (child.matches("sbx-icon, svg, i") || !!child.querySelector("sbx-icon, svg, i"));
      if (iconOnly) child.classList.add("sb-edit-icon");
      // heading link with text (like my groups): just tag the icon at the start
      else if (child.matches("a") && child.textContent?.trim()) {
        child.querySelectorAll<HTMLElement>(":scope > sbx-icon, :scope > svg, :scope > i").forEach((icon) => {
          icon.classList.add("sb-edit-icon");
        });
      }
    }

    const name = h3.textContent?.trim() ?? "";
    const chevron = document.createElement("button");
    chevron.type = "button";
    chevron.className = "sb-chevron";
    chevron.innerHTML = CHEVRON_SVG;
    chevron.setAttribute("aria-label", `Fold ${name}`);
    h3.appendChild(chevron);
    h3.classList.add("sb-collapsible");

    result.push({ name, heading: h3, chevron, body });
  }

  return result;
}
