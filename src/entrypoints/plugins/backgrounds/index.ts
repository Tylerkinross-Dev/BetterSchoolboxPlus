import { injectInlineStyles, uninjectInlineStyles } from "@/utils";
import { Plugin } from "@/utils/plugin";
import type { Slider } from "@/utils/storage";
import type { StorageState } from "@/utils/storage/state.svelte";

const ID = "backgrounds";
const PLUGIN_ID = `plugin-${ID}`;
const LAYER_ID = "stylebox-background";

export type BackgroundStyle = "image" | "aurora" | "drift" | "stars";

export const backgroundStyles: { id: BackgroundStyle; name: string; animated: boolean }[] = [
  { id: "image", name: "My picture", animated: false },
  { id: "aurora", name: "Aurora", animated: true },
  { id: "drift", name: "Drifting glow", animated: true },
  { id: "stars", name: "Twinkling stars", animated: true },
];

export type Settings = {
  style: StorageState<{ value: BackgroundStyle }>;
  image: StorageState<{ url: string }>;
  dim: StorageState<Slider>;
  blur: StorageState<Slider>;
};

// theme colours, with backups for when colours is off
const c = (name: string, fallback: string, alpha = 1) => `hsla(var(--ctp-${name}, ${fallback}), ${alpha})`;
const BASE = "0, 0%, 12%";

const pageStyles = `
html { background: ${c("base", BASE)} !important; }
body, .off-canvas-wrap, .inner-wrap, section.main, #container, #content, #header, .hybrid-bar,
body > .row, #content > .row { background: transparent !important; background-color: transparent !important; }
#${LAYER_ID} { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
#${LAYER_ID} .sb-dim { position: absolute; inset: 0; }

/* aurora: slow colour wash, very calming, does not help with homework */
#${LAYER_ID}.aurora .sb-fill {
  position: absolute; inset: -20%;
  background: linear-gradient(120deg, ${c("accent", "140, 50%, 60%")}, ${c("mauve", "270, 60%, 70%")},
    ${c("teal", "175, 50%, 60%")}, ${c("blue", "220, 70%, 70%")}, ${c("accent", "140, 50%, 60%")});
  background-size: 300% 300%;
  animation: sb-aurora 40s ease-in-out infinite;
}
@keyframes sb-aurora { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }

/* drift: three blurry blobs floating around */
#${LAYER_ID}.drift .sb-blob { position: absolute; width: 60vmax; height: 60vmax; border-radius: 50%; filter: blur(80px); opacity: .55; will-change: transform; }
#${LAYER_ID}.drift .sb-blob:nth-child(1) { background: ${c("accent", "140, 50%, 60%")}; top: -20vmax; left: -10vmax; animation: sb-drift1 45s ease-in-out infinite; }
#${LAYER_ID}.drift .sb-blob:nth-child(2) { background: ${c("mauve", "270, 60%, 70%")}; bottom: -25vmax; right: -15vmax; animation: sb-drift2 55s ease-in-out infinite; }
#${LAYER_ID}.drift .sb-blob:nth-child(3) { background: ${c("sky", "200, 70%, 70%")}; top: 30vh; left: 35vw; width: 40vmax; height: 40vmax; animation: sb-drift1 65s ease-in-out infinite reverse; }
@keyframes sb-drift1 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(25vw, 20vh); } }
@keyframes sb-drift2 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-30vw, -15vh); } }

/* stars: two layers of dots twinkling */
#${LAYER_ID}.stars .sb-fill { position: absolute; inset: 0; background: ${c("crust", "0, 0%, 6%")}; }
#${LAYER_ID}.stars .sb-stars { position: absolute; inset: 0; background-repeat: repeat; animation: sb-twinkle 6s ease-in-out infinite; }
#${LAYER_ID}.stars .sb-stars.a { background-image: radial-gradient(1.5px 1.5px at 20px 30px, #fff, transparent), radial-gradient(1px 1px at 90px 120px, #fff, transparent), radial-gradient(1.5px 1.5px at 160px 60px, #fff, transparent); background-size: 200px 160px; }
#${LAYER_ID}.stars .sb-stars.b { background-image: radial-gradient(1px 1px at 50px 90px, #fff, transparent), radial-gradient(1.5px 1.5px at 130px 20px, #fff, transparent); background-size: 170px 140px; animation-delay: -3s; }
@keyframes sb-twinkle { 0%, 100% { opacity: .9; } 50% { opacity: .25; } }

/* if your os says reduce motion, we listen */
@media (prefers-reduced-motion: reduce) { #${LAYER_ID} * { animation: none !important; } }
`;

export default new Plugin<Settings>(
  {
    id: ID,
    name: "Background",
    description: "Put a picture or a gentle animation behind Schoolbox.",
  },
  false,
  {
    style: { value: "drift" },
    image: { url: "" },
    dim: { value: 40, min: 0, max: 90 },
    blur: { value: 0, min: 0, max: 20 },
  },
  async (settings) => {
    const style = (await settings.style.get()).value;
    const image = (await settings.image.get()).url;
    const dim = (await settings.dim.get()).value;
    const blur = (await settings.blur.get()).value;

    if (style === "image" && !image) return;

    injectInlineStyles(pageStyles, PLUGIN_ID);

    const layer = document.createElement("div");
    layer.id = LAYER_ID;
    layer.className = style;

    if (style === "image") {
      const fill = document.createElement("div");
      fill.className = "sb-fill";
      Object.assign(fill.style, {
        position: "absolute",
        inset: `-${blur * 2}px`,
        backgroundImage: `url("${image.replace(/"/g, "%22")}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: blur ? `blur(${blur}px)` : "",
      });
      layer.appendChild(fill);
    } else if (style === "aurora") {
      layer.innerHTML = `<div class="sb-fill"></div>`;
    } else if (style === "drift") {
      layer.innerHTML = `<div class="sb-blob"></div><div class="sb-blob"></div><div class="sb-blob"></div>`;
    } else if (style === "stars") {
      layer.innerHTML = `<div class="sb-fill"></div><div class="sb-stars a"></div><div class="sb-stars b"></div>`;
    }

    // tint with the theme bg so text is still readable on top
    const dimmer = document.createElement("div");
    dimmer.className = "sb-dim";
    dimmer.style.background = c("base", BASE, dim / 100);
    layer.appendChild(dimmer);

    document.body.prepend(layer);
  },
  () => {
    document.getElementById(LAYER_ID)?.remove();
    uninjectInlineStyles(PLUGIN_ID);
  },
  ["body"],
  true,
);
