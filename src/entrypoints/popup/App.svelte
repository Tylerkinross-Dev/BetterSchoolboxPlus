<script lang="ts">
  import { browser, onMount } from "#imports";
  import { sendMessage } from "@/utils";
  import { APP_NAME } from "@/utils/constants";
  import { getAccent, getPalette, hslCss, isDark } from "@/utils/palette";
  import { refreshActiveTab } from "@/utils/profiles";
  import { globalSettings } from "@/utils/storage";
  import { House, Image, Paintbrush, Palette, PanelsTopLeft, RotateCw, Sparkles } from "@lucide/svelte";

  import Router from "svelte-spa-router";
  import active from "svelte-spa-router/active";
  import Background from "./routes/Background.svelte";
  import Extras from "./routes/Extras.svelte";
  import Home from "./routes/Home.svelte";
  import Layout from "./routes/Layout.svelte";
  import Colours from "./routes/Themes.svelte";
  import Design from "./routes/Design.svelte";

  const routes = {
    "/": Home,
    "/colours": Colours,
    "/design": Design,
    "/background": Background,
    "/layout": Layout,
    "/extras": Extras,
  };

  const tabs = [
    { path: "/", label: "Home", icon: House },
    { path: "/colours", label: "Colours", icon: Palette },
    { path: "/design", label: "Design", icon: Paintbrush },
    { path: "/background", label: "Backdrop", icon: Image },
    { path: "/layout", label: "Layout", icon: PanelsTopLeft },
    { path: "/extras", label: "Extras", icon: Sparkles },
  ];

  // popup uses the same colours you picked
  $effect(() => {
    const flavour = globalSettings.state.themeFlavour;
    const palette = getPalette(flavour);
    const root = document.documentElement;
    for (const [name, hsl] of Object.entries(palette)) {
      root.style.setProperty(`--catppuccin-color-${name}`, hslCss(hsl));
    }
    root.style.setProperty("--ctp-accent", hslCss(getAccent(flavour, globalSettings.state.themeAccent)));
    root.style.colorScheme = isDark(flavour) ? "dark" : "light";
  });

  // make the refresh button light up once something changes
  let changed = $state(false);

  onMount(() => {
    sendMessage({ type: "updateIcon" });
    const onChange = (_: unknown, area: string) => {
      if (area === "local") changed = true;
    };
    browser.storage.onChanged.addListener(onChange);

    // switching tabs starts at the top, not wherever you were scrolled before
    const toTop = () => window.scrollTo({ top: 0, behavior: "instant" });
    window.addEventListener("hashchange", toTop);

    return () => {
      browser.storage.onChanged.removeListener(onChange);
      window.removeEventListener("hashchange", toTop);
    };
  });
</script>

<main class="flex flex-col bg-ctp-base px-3 pb-4">
  <!-- header + tabs stay stuck at the top (chrome caps popups at 600px tall, sadly) -->
  <div class="sticky top-0 z-20 -mx-3 mb-3 flex flex-col gap-2 border-b border-ctp-surface0 bg-ctp-base/95 px-3 pt-3 pb-2 backdrop-blur">
  <header class="flex items-center justify-between rounded-xl bg-ctp-mantle px-3 py-2">
    <div class="flex items-center gap-2.5">
      <img src="/icon/48.png" alt="" class="size-8 {globalSettings.state.global ? '' : 'grayscale'}" />
      <div class="leading-tight">
        <h1 class="text-base font-semibold text-ctp-text">{APP_NAME}</h1>
        <p class="text-xs text-ctp-subtext0">{globalSettings.state.global ? "On" : "Off: normal Schoolbox"}</p>
      </div>
    </div>
    <button
      class="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium {changed
        ? 'animate-pulse bg-(--ctp-accent) text-ctp-crust'
        : 'bg-ctp-surface0 text-ctp-subtext1 hover:bg-(--ctp-accent)/25 hover:text-ctp-text'}"
      title="Reload the Schoolbox page"
      onclick={async () => {
        await refreshActiveTab();
        changed = false;
      }}>
      <RotateCw size={14} />
      {changed ? "Refresh to apply" : "Refresh page"}
    </button>
  </header>

  <nav class="grid grid-cols-6 gap-1 rounded-xl bg-ctp-mantle p-1" id="navbar">
    {#each tabs as tab (tab.path)}
      <a
        href="#{tab.path}"
        class="flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] text-ctp-subtext0"
        use:active={{ path: tab.path === "/" ? "/" : new RegExp(`^${tab.path}`), className: "active" }}>
        <tab.icon size={18} />
        {tab.label}
      </a>
    {/each}
  </nav>
  </div>

  <Router {routes} />
</main>
