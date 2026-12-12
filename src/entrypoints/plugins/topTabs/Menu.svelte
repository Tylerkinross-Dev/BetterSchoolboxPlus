<script lang="ts">
  import Toggle from "@/entrypoints/popup/components/inputs/Toggle.svelte";
  import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw } from "@lucide/svelte";
  import type { Settings } from ".";
  import { foundTabs } from ".";

  let { settings }: { settings: Settings } = $props();

  let prefs = $derived(settings.prefs.state);

  // tabs in your order (new ones get added at the end)
  let ordered = $derived.by(() => {
    const tabs = [...foundTabs.state.tabs];
    const rank = (id: string) => {
      const i = prefs.order.indexOf(id);
      return i === -1 ? Infinity : i;
    };
    return tabs.sort((a, b) => rank(a.id) - rank(b.id));
  });

  function move(index: number, by: number) {
    const ids = ordered.map((t) => t.id);
    const target = index + by;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    settings.prefs.state.order = ids;
  }

  function reset() {
    settings.prefs.state = { hidden: {}, labels: {}, order: [] };
  }
</script>

<Toggle
  text="Show every tab in the top bar"
  description="Schoolbox normally moves tabs that don’t fit into the left menu. This puts them all along the top instead, which can get crowded (scroll sideways if there are lots)."
  size="small"
  id="showAllTabs"
  bind:checked={settings.showAll.state.toggle} />

<div class="mt-3"></div>

{#if ordered.length === 0}
  <p class="rounded-xl bg-ctp-surface0 p-3 text-sm text-ctp-subtext0">
    Open Schoolbox in a tab first. Better Schoolbox+ will find your tabs there and list them here.
  </p>
{:else}
  <div class="flex flex-col gap-1.5">
    {#each ordered as tab, i (tab.id)}
      {@const hidden = !!prefs.hidden[tab.id]}
      <div class="flex items-center gap-1.5 rounded-xl bg-ctp-surface0 p-1.5 {hidden ? 'opacity-50' : ''}">
        <button
          class="small text-ctp-subtext0 hover:bg-(--ctp-accent)/25 hover:text-ctp-text"
          title={hidden ? "Show this tab" : "Hide this tab"}
          onclick={() => (settings.prefs.state.hidden[tab.id] = !hidden)}>
          {#if hidden}<EyeOff size={16} />{:else}<Eye size={16} />{/if}
        </button>
        <input
          class="min-w-0 flex-1 rounded-lg bg-ctp-base px-2 py-1 text-sm text-ctp-text"
          placeholder={tab.label}
          value={prefs.labels[tab.id] ?? ""}
          title="Type a new name, or leave empty to keep the original"
          onchange={(e) => (settings.prefs.state.labels[tab.id] = e.currentTarget.value)} />
        <button
          class="small text-ctp-subtext0 hover:bg-(--ctp-accent)/25 hover:text-ctp-text disabled:opacity-30"
          title="Move up"
          disabled={i === 0}
          onclick={() => move(i, -1)}><ArrowUp size={16} /></button>
        <button
          class="small text-ctp-subtext0 hover:bg-(--ctp-accent)/25 hover:text-ctp-text disabled:opacity-30"
          title="Move down"
          disabled={i === ordered.length - 1}
          onclick={() => move(i, 1)}><ArrowDown size={16} /></button>
      </div>
    {/each}
  </div>
  <button
    class="mt-2 flex items-center gap-1.5 self-start rounded-lg px-2 py-1 text-xs text-ctp-subtext0 hover:bg-(--ctp-accent)/25"
    onclick={reset}><RotateCcw size={14} /> Undo all tab changes</button>
{/if}
