<script lang="ts">
  import { browser } from "#imports";
  import { plugins } from "@/entrypoints/plugins.content";
  import type { Settings as StyleSettings } from "@/entrypoints/plugins/customStyles";
  import type { PickerMessage } from "@/entrypoints/plugins/customStyles/picker";
  import type { Settings as TemplateSettings } from "@/entrypoints/plugins/templates";
  import { templates } from "@/entrypoints/plugins/templates";
  import { MousePointerClick, Pencil, Trash2 } from "@lucide/svelte";
  import Section from "../components/Section.svelte";

  const get = (id: string) => plugins.find((p) => p.meta.id === id)!;
  const tpl = get("templates");
  const tplSettings = tpl.settings as TemplateSettings;
  const styles = get("customStyles");
  const styleSettings = styles.settings as StyleSettings;

  let error = $state("");

  // talk to whatever schoolbox tab the popup was opened on
  async function sendToPage(msg: PickerMessage) {
    error = "";
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (tab?.id === undefined) throw new Error("no tab");
      await browser.tabs.sendMessage(tab.id, msg);
      window.close();
    } catch {
      error = "Open your Schoolbox tab first (and refresh it if you just installed or updated), then try again.";
    }
  }

  // saved colours use the page's variable names, the popup calls them something else. annoying
  function swatch(value?: string) {
    if (!value) return "transparent";
    const m = value.match(/^hsl\(var\(--ctp-([a-z0-9]+)/);
    if (!m) return value;
    return m[1] === "accent" ? "var(--ctp-accent)" : `var(--catppuccin-color-${m[1]})`;
  }

  function remove(id: string) {
    styleSettings.rules.state.list = styleSettings.rules.state.list.filter((r) => r.id !== id);
  }
</script>

<Section
  id="templates-toggle"
  title="Layout template"
  description="Change the whole look of Schoolbox in one tap. Templates use your colours from the Colours page."
  bind:checked={tpl.toggle.state.toggle}>
  <div class="grid grid-cols-2 gap-2">
    {#each templates as t (t.id)}
      {@const on = tplSettings.template.state.value === t.id}
      <button
        class="flex flex-col gap-2 rounded-xl p-2 text-left {on
          ? 'bg-(--ctp-accent)/25 outline-2 outline-(--ctp-accent) outline-solid'
          : 'bg-ctp-surface0 hover:bg-(--ctp-accent)/20'}"
        onclick={() => (tplSettings.template.state.value = t.id)}>
        <!-- tiny preview of the template -->
        <span class="preview {t.id}">
          <span class="side"></span>
          <span class="top"></span>
          <span class="c1"></span>
          <span class="c2"></span>
        </span>
        <span class="text-sm text-ctp-text">{t.name}</span>
        <span class="text-[11px] leading-snug text-ctp-subtext0">{t.description}</span>
      </button>
    {/each}
  </div>
</Section>

<Section
  id="styles-toggle"
  title="Style anything"
  description="Pick any part of Schoolbox, then change its colour, corners, shadow, size or hide it. It changes everywhere that part appears."
  bind:checked={styles.toggle.state.toggle}>
  <button
    class="flex items-center justify-center gap-2 rounded-xl bg-(--ctp-accent) px-3 py-2.5 font-semibold text-ctp-crust hover:opacity-90"
    onclick={() => sendToPage({ type: "pickElement" })}>
    <MousePointerClick size={18} /> Pick something on the page
  </button>
  {#if error}<p class="mt-2 text-sm text-ctp-red">{error}</p>{/if}

  {#if styleSettings.rules.state.list.length}
    <h4 class="mt-4 mb-1 text-xs font-semibold tracking-wide text-(--ctp-accent) uppercase">My styles</h4>
    <div class="flex flex-col gap-1.5">
      {#each styleSettings.rules.state.list as rule (rule.id)}
        <div class="flex items-center gap-2 rounded-xl bg-ctp-surface0 p-2 {rule.enabled ? '' : 'opacity-50'}">
          <span
            class="size-6 shrink-0 rounded-md border border-ctp-surface2"
            style="background:{rule.styles.hidden ? 'transparent' : swatch(rule.styles.background)}"></span>
          <div class="min-w-0 flex-1">
            <span class="block truncate text-sm text-ctp-text">{rule.name}</span>
            <span class="block truncate text-[11px] text-ctp-overlay1">{rule.styles.hidden ? "Hidden" : rule.selector}</span>
          </div>
          <label class="group relative shrink-0 cursor-pointer" title={rule.enabled ? "Turn off" : "Turn on"}>
            <input type="checkbox" class="peer sr-only" bind:checked={rule.enabled} aria-label="Use {rule.name}" />
            <span class="slider small"></span>
          </label>
          <button
            class="small text-ctp-subtext0 hover:bg-(--ctp-accent)/25 hover:text-ctp-text"
            title="Edit on the page"
            onclick={() => sendToPage({ type: "editStyle", id: rule.id })}><Pencil size={16} /></button>
          <button
            class="small text-ctp-subtext0 hover:bg-ctp-red hover:text-ctp-crust"
            title="Delete"
            onclick={() => {
              if (confirm(`Delete "${rule.name}"?`)) remove(rule.id);
            }}><Trash2 size={16} /></button>
        </div>
      {/each}
    </div>
  {:else}
    <p class="mt-3 text-sm text-ctp-subtext0">
      Tip: after picking, press ↑ on your keyboard to grab the bigger box around what you hovered.
    </p>
  {/if}
</Section>

<style>
  .preview {
    position: relative;
    display: block;
    height: 54px;
    border-radius: 8px;
    overflow: hidden;
    background: var(--catppuccin-color-base);
    border: 1px solid var(--catppuccin-color-surface1);
  }
  .preview > span {
    position: absolute;
  }
  .side {
    left: 0;
    top: 0;
    bottom: 0;
    width: 18px;
    background: var(--catppuccin-color-mantle);
  }
  .top {
    left: 18px;
    right: 0;
    top: 0;
    height: 10px;
    background: var(--catppuccin-color-mantle);
  }
  .c1,
  .c2 {
    top: 16px;
    bottom: 6px;
    background: var(--catppuccin-color-surface0);
    border-radius: 3px;
  }
  .c1 {
    left: 24px;
    width: 52px;
  }
  .c2 {
    left: 82px;
    right: 6px;
  }
  .glass {
    background: linear-gradient(135deg, var(--ctp-accent), var(--catppuccin-color-mauve));
  }
  .glass .side,
  .glass .top {
    background: rgb(0 0 0 / 0.35);
  }
  .glass .c1,
  .glass .c2 {
    background: rgb(255 255 255 / 0.25);
    border: 1px solid rgb(255 255 255 / 0.35);
    border-radius: 6px;
  }
  .gradient .side {
    background: linear-gradient(170deg, var(--ctp-accent), var(--catppuccin-color-mauve));
  }
  .gradient .top {
    background: linear-gradient(90deg, var(--catppuccin-color-mauve), var(--ctp-accent));
  }
  .soft .c1,
  .soft .c2 {
    border-radius: 9px;
    box-shadow: 0 4px 8px rgb(0 0 0 / 0.35);
  }
  .outline .c1,
  .outline .c2 {
    background: transparent;
    border: 1.5px solid var(--ctp-accent);
    border-radius: 5px;
  }
</style>
