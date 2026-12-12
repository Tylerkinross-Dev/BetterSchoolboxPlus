import { injectInlineStyles, uninjectInlineStyles } from "@/utils";
import { Plugin } from "@/utils/plugin";
import type { StorageState } from "@/utils/storage/state.svelte";

const ID = "templates";
const PLUGIN_ID = `plugin-${ID}`;

export type TemplateId = "glass" | "gradient" | "soft" | "outline";

export type Settings = {
  template: StorageState<{ value: TemplateId }>;
};

// colour helpers (with backups for when colours is off)
const c = (name: string, fallback: string, alpha?: number) =>
  alpha === undefined ? `hsl(var(--ctp-${name}, ${fallback}))` : `hsla(var(--ctp-${name}, ${fallback}), ${alpha})`;
const ACCENT = "140, 45%, 60%";
const MAUVE = "267, 84%, 81%";
const BASE = "0, 0%, 16%";
const SURFACE = "0, 0%, 24%";
const TEXT = "0, 0%, 92%";
const CRUST = "0, 0%, 10%";

// the boxes schoolbox puts content in
// (not the bits inside class page components, there the whole component is the card, see CLASS_CARD)
const notInComponent = (sel: string) => `${sel}:not(#component-layout .component-container *)`;
const CARDS = [
  "#content .island > section",
  ".component-container section.content",
  "[data-timetable-container] > section",
  ".v-card",
  ".information-list",
  ".fc",
  "#news-component",
]
  .map(notInComponent)
  .join(",\n");
// outer panels only (frosted glass uses this so we don't get glass inside glass inside glass)
const GLASS_PANELS = ["#content .island > section", "[data-timetable-container] > section", ".v-card"]
  .map(notInComponent)
  .join(", ");

// on class pages each component (title bar + content) is one card. the inside stays flat + square
// so there's no rounded box in a rounded box with weird colour showing round the edges.
// ("html" at the front so these win over the other rules no matter the load order. specificity go brrr)
const CLASS_CARD = "html #component-layout .component-container";
const classCardBase = (radius: number) => `
${CLASS_CARD} {
  border-radius: ${radius}px !important;
  overflow: clip !important;
  background: ${c("surface0", SURFACE)} !important;
}
${CLASS_CARD} .component-titlebar { border-radius: 0 !important; }
/* content area uses the card colour so the whole card is one colour */
${CLASS_CARD} :is(.island > section, section.content) { background: transparent !important; }
${CLASS_CARD} :is(.island > section, section.content, .component-action, .component-action > section) {
  border-radius: 0 !important;
  box-shadow: none !important;
  border: none !important;
  margin-bottom: 0 !important;
}
`;
const SIDEBAR = "#left-menu";
const TOPBAR = "#hybrid-bar .tab-bar, #hybrid-bar";
const TITLES = ".component-titlebar, #news-component .tabs, .Schoolbox_Calendar_Component_Dashboard_Controller .fc-list-heading td";

export const templates: { id: TemplateId; name: string; description: string }[] = [
  { id: "glass", name: "Frosted glass", description: "See-through, blurred panels over a soft colour glow (or your Backdrop)." },
  { id: "gradient", name: "Gradient bars", description: "Side and top bars fade from your highlight colour to purple." },
  { id: "soft", name: "Soft cards", description: "Extra-round panels that float with gentle shadows." },
  { id: "outline", name: "Outline", description: "Clean panels with a thin highlight-coloured border." },
];

const CSS: Record<TemplateId, string> = {
  glass: `
/* glass needs something behind it to blur, so: soft theme-coloured glow behind the page
   (a Backdrop picture or animation, if you've set one, sits on top of this) */
html {
  background:
    radial-gradient(60vmax 60vmax at 12% 8%, ${c("accent", ACCENT, 0.35)}, transparent 60%),
    radial-gradient(55vmax 55vmax at 92% 88%, ${c("mauve", MAUVE, 0.3)}, transparent 60%),
    ${c("base", BASE)} !important;
  background-attachment: fixed !important;
}
body, .off-canvas-wrap, .inner-wrap, section.main, #container, #content, #header,
body > .row, #content > .row { background: transparent !important; }

/* only the outer panel is glass, everything inside is see-through. no glass-ception */
${GLASS_PANELS} {
  background: ${c("surface0", SURFACE, 0.5)} !important;
  backdrop-filter: blur(18px) saturate(1.3);
  -webkit-backdrop-filter: blur(18px) saturate(1.3);
  border: 1px solid ${c("text", TEXT, 0.12)} !important;
  border-radius: 18px !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, .25), inset 0 1px 0 ${c("text", TEXT, 0.08)} !important;
}
:is(${GLASS_PANELS}) :is(section, .content, .information-list, .fc, .empty-state, #news-component, .card, .v-card, .scrollable) {
  background: transparent !important;
  box-shadow: none !important;
  border-color: ${c("text", TEXT, 0.08)} !important;
}
:is(${GLASS_PANELS}) .information-list > li { background: ${c("text", TEXT, 0.03)} !important; }

${classCardBase(18)}
${CLASS_CARD} {
  background: ${c("surface0", SURFACE, 0.5)} !important;
  backdrop-filter: blur(18px) saturate(1.3);
  -webkit-backdrop-filter: blur(18px) saturate(1.3);
  border: 1px solid ${c("text", TEXT, 0.12)} !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, .25), inset 0 1px 0 ${c("text", TEXT, 0.08)} !important;
}
${CLASS_CARD} :is(section, .content, .information-list, .fc, .empty-state, .card, .scrollable, .component-action) {
  background: transparent !important;
}

/* title bars: light tint of the highlight colour instead of solid green
   ("html" makes this beat the theme's own setting whatever the load order) */
html #component-layout {
  --left-head-bg: ${c("accent", ACCENT, 0.22)} !important;
  --right-head-bg: ${c("accent", ACCENT, 0.22)} !important;
  --top-head-bg: ${c("accent", ACCENT, 0.22)} !important;
}
#content .component-container { background: transparent !important; }
.component-titlebar, .component-titlebar h2, .component-titlebar h3, .component-titlebar a {
  color: ${c("text", TEXT)} !important;
}
#news-component .tabs, .fc-list-heading td { background: ${c("accent", ACCENT, 0.12)} !important; }

/* sidebar: glass all the way down, logo area included */
html:root {
  --logo-background: transparent !important;
  --off-canvas-background: transparent !important;
}
${SIDEBAR} {
  background: ${c("mantle", BASE, 0.35)} !important;
  backdrop-filter: blur(22px) saturate(1.3);
  -webkit-backdrop-filter: blur(22px) saturate(1.3);
  border-right: 1px solid ${c("text", TEXT, 0.08)} !important;
}
${SIDEBAR} .logo-wrapper, ${SIDEBAR} .row, ${SIDEBAR} nav, ${SIDEBAR} ul, ${SIDEBAR} li,
${SIDEBAR} .nav-wrapper, ${SIDEBAR} .off-canvas-list, ${SIDEBAR} .accordion,
${SIDEBAR} .account-menu-mobile, ${SIDEBAR} .accordion-navigation, ${SIDEBAR} .content {
  background: transparent !important;
}

/* notifications panel slides over the page so it needs to be solid enough to actually read */
.right-off-canvas-menu {
  background: ${c("mantle", BASE, 0.82)} !important;
  backdrop-filter: blur(24px) saturate(1.3);
  -webkit-backdrop-filter: blur(24px) saturate(1.3);
  border-left: 1px solid ${c("text", TEXT, 0.1)} !important;
  box-shadow: -10px 0 30px rgba(0, 0, 0, .25) !important;
  /* sits above the top bar (z-index wars, round 47) */
  z-index: 50 !important;
}

/* top bar: glass too, fading into the highlight colour behind your photo
   so the square photo blends in instead of looking stuck on */
#hybrid-bar, #hybrid-bar .tab-bar {
  background: linear-gradient(90deg,
    ${c("mantle", BASE, 0.4)} 0%, ${c("mantle", BASE, 0.4)} 70%, ${c("accent", ACCENT, 0.4)} 100%) !important;
  backdrop-filter: blur(22px) saturate(1.3);
  -webkit-backdrop-filter: blur(22px) saturate(1.3);
  border-bottom: 1px solid ${c("text", TEXT, 0.08)} !important;
}
#hybrid-bar .tab-bar { backdrop-filter: none; -webkit-backdrop-filter: none; border-bottom: none !important; }
/* the blur makes the bar its own layer, so lift that layer above the page or the
   profile menu + other dropdowns open UNDER the panels. ask me how i know */
#hybrid-bar { position: relative; z-index: 40 !important; }
#hybrid-bar .tab-bar-section, #hybrid-bar .left-small, #hybrid-bar .right-small, #hybrid-bar .right-small a,
#hybrid-bar #notifications, #top-menu, #top-menu > li > a {
  background: transparent !important;
}
#top-menu > li > a:hover { background: ${c("text", TEXT, 0.08)} !important; }
html body #hybrid-bar .sbx-header-search .sbx-search-input__button {
  background-color: transparent !important;
}
html body #hybrid-bar .sbx-header-search:hover .sbx-search-input__button,
html body #hybrid-bar .sbx-header-search.focus .sbx-search-input__button {
  background-color: ${c("text", TEXT, 0.1)} !important;
}
`,
  gradient: `
/* one gradient down the whole sidebar, inner bits go see-through so it shows */
${SIDEBAR} {
  background: linear-gradient(170deg, ${c("accent", ACCENT, 0.9)}, ${c("mauve", MAUVE, 0.85)}) !important;
}
${SIDEBAR} .row, ${SIDEBAR} nav, ${SIDEBAR} ul, ${SIDEBAR} li, ${SIDEBAR} .nav-wrapper,
${SIDEBAR} .off-canvas-list, ${SIDEBAR} .accordion, ${SIDEBAR} .account-menu-mobile,
${SIDEBAR} .logo-wrapper, ${SIDEBAR} .content, ${SIDEBAR} .accordion-navigation {
  background: transparent !important;
}
/* dark text + icons so you can actually read them on the bright gradient */
${SIDEBAR}, ${SIDEBAR} a, ${SIDEBAR} h3, ${SIDEBAR} span, ${SIDEBAR} li, ${SIDEBAR} label {
  color: ${c("crust", CRUST)} !important;
  opacity: 1 !important;
}
${SIDEBAR} sbx-icon, ${SIDEBAR} svg { color: ${c("crust", CRUST)} !important; }
${SIDEBAR} a:hover { background: ${c("crust", CRUST, 0.1)} !important; }
${SIDEBAR} .sb-chevron { background: ${c("crust", CRUST, 0.15)} !important; color: ${c("crust", CRUST)} !important; }

/* the whole top bar, search/photo/bell area included */
#hybrid-bar, #hybrid-bar .tab-bar {
  background: linear-gradient(90deg, ${c("mauve", MAUVE, 0.85)}, ${c("accent", ACCENT, 0.85)}) !important;
}
#hybrid-bar .tab-bar-section, #hybrid-bar .left-small, #top-menu, #top-menu > li > a {
  background: transparent !important;
}
/* search/photo/bell area stays solid (gradient's end colour) so nothing shows through */
#hybrid-bar .right-small, #hybrid-bar .right-small a, #hybrid-bar #notifications,
html body #hybrid-bar .sbx-header-search .sbx-search-input__button {
  background-color: ${c("accent", ACCENT)} !important;
  background-image: none !important;
}
#top-menu > li > a:hover, #hybrid-bar .sbx-search-input__button:hover { background: ${c("crust", CRUST, 0.12)} !important; }
#top-menu > li > a, #top-menu > li > a span, #top-menu sbx-icon,
#hybrid-bar .right-small a, #hybrid-bar .sbx-search-input__button { color: ${c("crust", CRUST)} !important; }

${CARDS} { border-radius: 14px !important; }
${classCardBase(14)}
`,
  soft: `
${CARDS} {
  border-radius: 22px !important;
  border: none !important;
  box-shadow: 0 10px 28px rgba(0, 0, 0, .22), 0 2px 6px rgba(0, 0, 0, .12) !important;
}
#content .island { margin-bottom: 1.25rem; }
${TITLES} { border-radius: 22px 22px 0 0 !important; }
${classCardBase(22)}
${CLASS_CARD} { box-shadow: 0 10px 28px rgba(0, 0, 0, .22), 0 2px 6px rgba(0, 0, 0, .12) !important; }
`,
  outline: `
${CARDS} {
  background: transparent !important;
  border: 1.5px solid ${c("accent", ACCENT, 0.55)} !important;
  border-radius: 12px !important;
  box-shadow: none !important;
}
${SIDEBAR} { border-right: 1.5px solid ${c("accent", ACCENT, 0.4)} !important; }
#hybrid-bar { border-bottom: 1.5px solid ${c("accent", ACCENT, 0.4)} !important; }
${classCardBase(12)}
${CLASS_CARD} { border: 1.5px solid ${c("accent", ACCENT, 0.55)} !important; }
`,
};

export default new Plugin<Settings>(
  {
    id: ID,
    name: "Layout Template",
    description: "Gives the whole site a new look: frosted glass, gradient bars, soft cards or outlines.",
  },
  false,
  {
    template: { value: "glass" },
  },
  async (settings) => {
    const { value } = await settings.template.get();
    injectInlineStyles(CSS[value] ?? "", PLUGIN_ID);
  },
  () => uninjectInlineStyles(PLUGIN_ID),
  [],
  true,
);
