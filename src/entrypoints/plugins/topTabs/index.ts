import { storage } from "#imports";
import { injectInlineStyles, uninjectInlineStyles } from "@/utils";
import { Plugin } from "@/utils/plugin";
import type { Toggle } from "@/utils/storage";
import type { StorageState } from "@/utils/storage/state.svelte";
import { StorageState as State } from "@/utils/storage/state.svelte";

const ID = "topTabs";

export interface TabPrefs {
  hidden: Record<string, boolean>;
  labels: Record<string, string>;
  order: string[];
}

export type Settings = {
  prefs: StorageState<TabPrefs>;
  showAll: StorageState<Toggle>;
};

export interface FoundTab {
  id: string;
  label: string;
}

// tabs we saw on the last schoolbox page so the popup can list them
// (kept separate from the plugin settings so profiles don't save it)
export const foundTabs = new State(
  storage.defineItem<{ tabs: FoundTab[] }>("local:topTabsFound", {
    fallback: { tabs: [] },
  }),
);

// where the main tabs live: the top bar + the mobile/side copy
const MENUS = "#top-menu, #overflow-nav";
const HIDDEN = "data-stylebox-hidden";

// schoolbox hides every tab with css then its own script shows the ones that fit.
// we only add our own attribute so we never undo what schoolbox decided (learnt that the hard way, tabs vanished)
const hideStyles = `[${HIDDEN}] { display: none !important; }`;

// "show every tab": cram them all in the top bar, scroll sideways if there's too many
const showAllStyles = `
#hybrid-bar .tab-bar-section { display: flex; align-items: stretch; }
#top-menu { display: flex !important; flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; min-width: 0; height: auto !important; }
/* tabs fit their label and can squish a bit before the row has to scroll */
#top-menu > li:not([${HIDDEN}]) { display: block !important; flex: 0 1 auto; width: auto !important; min-width: min-content; }
#top-menu > li > a { padding-left: .5rem !important; padding-right: .5rem !important; white-space: nowrap; }
/* fade at the end of the row when there's more tabs to scroll to */
#top-menu.sbp-more-tabs {
  -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 48px), transparent);
  mask-image: linear-gradient(to right, #000 calc(100% - 48px), transparent);
}
`;

// search, photo and bell float over the right of the top bar and they're different sizes at
// every school, so measure where they start and stop the tabs just before them
const RIGHT_CONTROLS = [
  ".sbx-search-input__button",
  "#profile-drop",
  "#notification-toggle",
  "#notifications",
  "#hybrid-bar .right-small",
  "#hybrid-bar .account-menu",
].join(", ");

let fitObserver: ResizeObserver | null = null;
let fitTimers: ReturnType<typeof setTimeout>[] = [];

function updateFade(menu: HTMLElement) {
  // fade goes away once you hit the last tab
  menu.classList.toggle("sbp-more-tabs", menu.scrollWidth - menu.scrollLeft > menu.clientWidth + 4);
}

function fitTabs() {
  const menu = document.querySelector<HTMLElement>("#top-menu");
  const bar = document.querySelector<HTMLElement>("#hybrid-bar");
  if (!menu || !bar) return;

  // (left edge doesn't change with width, so this doesn't mess with the scroll. it used to. it snapped back. it was bad)
  const start = menu.getBoundingClientRect().left;
  let edge = Infinity;
  for (const el of bar.querySelectorAll<HTMLElement>(RIGHT_CONTROLS)) {
    if (menu.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.left < start + 120) continue;
    edge = Math.min(edge, r.left);
  }
  const width = edge === Infinity ? "" : `${Math.max(120, edge - start - 8)}px`;
  if (menu.style.maxWidth !== width) {
    if (width) menu.style.setProperty("max-width", width, "important");
    else menu.style.removeProperty("max-width");
  }
  updateFade(menu);
}

// most mice only scroll up/down so turn that into sideways scrolling over the tabs
function onWheel(e: WheelEvent) {
  const menu = e.currentTarget as HTMLElement;
  if (menu.scrollWidth <= menu.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const before = menu.scrollLeft;
  menu.scrollLeft += e.deltaY;
  if (menu.scrollLeft !== before) e.preventDefault();
  updateFade(menu);
}

const onScroll = (e: Event) => updateFade(e.currentTarget as HTMLElement);

function startFitting() {
  fitTabs();
  const menu = document.querySelector<HTMLElement>("#top-menu");
  menu?.addEventListener("scroll", onScroll, { passive: true });
  menu?.addEventListener("wheel", onWheel, { passive: false });
  const bar = document.querySelector("#hybrid-bar");
  if (bar) {
    fitObserver = new ResizeObserver(() => fitTabs());
    fitObserver.observe(bar);
  }
  // search + photo can show up a bit after the page loads, so wait for them
  fitTimers = [setTimeout(fitTabs, 400), setTimeout(fitTabs, 1500)];
  window.addEventListener("load", fitTabs, { once: true });
}

function stopFitting() {
  fitObserver?.disconnect();
  fitObserver = null;
  fitTimers.forEach(clearTimeout);
  fitTimers = [];
  const menu = document.querySelector<HTMLElement>("#top-menu");
  menu?.removeEventListener("scroll", onScroll);
  menu?.removeEventListener("wheel", onWheel);
  menu?.style.removeProperty("max-width");
  menu?.classList.remove("sbp-more-tabs");
}

const originalOrder = new Map<HTMLElement, HTMLElement[]>();
const originalLabels = new Map<HTMLElement, string>();

const tabItems = (menu: Element) => Array.from(menu.querySelectorAll<HTMLElement>(":scope > li[data-id]"));
const labelOf = (li: HTMLElement) => li.querySelector<HTMLElement>("a > span");

export default new Plugin<Settings>(
  {
    id: ID,
    name: "Customise Top Tabs",
    description: "Hide, rename and reorder the tabs along the top of Schoolbox.",
  },
  true,
  {
    prefs: { hidden: {}, labels: {}, order: [] },
    // off: schoolbox shoves tabs that don't fit into the side menu like normal
    showAll: { toggle: false },
  },
  async (settings) => {
    await rememberTabs();
    injectInlineStyles(hideStyles, `plugin-${ID}-hide`);
    const showAll = (await settings.showAll.get()).toggle;
    if (showAll) injectInlineStyles(showAllStyles, `plugin-${ID}-showall`);
    apply(await settings.prefs.get());
    if (showAll) startFitting();
  },
  () => {
    uninjectInlineStyles(`plugin-${ID}-hide`);
    uninjectInlineStyles(`plugin-${ID}-showall`);
    stopFitting();
    restore();
  },
  ["#top-menu"],
  true,
);

async function rememberTabs() {
  const menu = document.querySelector("#top-menu");
  if (!menu) return;

  const tabs = tabItems(menu).map((li) => ({
    id: li.dataset.id!,
    label: (originalLabels.get(li) ?? labelOf(li)?.textContent ?? "").trim(),
  }));

  const saved = (await foundTabs.get()).tabs;
  if (JSON.stringify(saved) !== JSON.stringify(tabs)) {
    await foundTabs.set({ tabs });
  }
}

function apply(prefs: TabPrefs) {
  for (const menu of document.querySelectorAll<HTMLElement>(MENUS)) {
    const items = tabItems(menu);
    if (!originalOrder.has(menu)) originalOrder.set(menu, items);

    for (const li of items) {
      const id = li.dataset.id!;
      li.toggleAttribute(HIDDEN, !!prefs.hidden[id]);

      const span = labelOf(li);
      if (span) {
        if (!originalLabels.has(li)) originalLabels.set(li, span.textContent ?? "");
        const custom = prefs.labels[id]?.trim();
        span.textContent = custom || originalLabels.get(li)!;
      }
    }

    if (prefs.order.length) {
      const rank = (li: HTMLElement) => {
        const i = prefs.order.indexOf(li.dataset.id!);
        return i === -1 ? prefs.order.length : i;
      };
      [...items].sort((a, b) => rank(a) - rank(b)).forEach((li) => menu.appendChild(li));
    }
  }
}

function restore() {
  for (const [menu, items] of originalOrder) {
    for (const li of items) {
      li.removeAttribute(HIDDEN);
      const span = labelOf(li);
      if (span && originalLabels.has(li)) span.textContent = originalLabels.get(li)!;
      menu.appendChild(li);
    }
  }
}
