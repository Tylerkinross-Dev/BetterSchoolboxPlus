<script lang="ts">
  import { plugins } from "@/entrypoints/plugins.content";
  import type { PluginInstance } from "@/entrypoints/plugins.content";
  import { snippets } from "@/entrypoints/snippets.content";
  import { globalSettings } from "@/utils/storage";
  import { Settings } from "@lucide/svelte";
  import type { Component } from "svelte";
  import { onMount } from "svelte";
  import Modal from "../components/Modal.svelte";
  import Section from "../components/Section.svelte";
  import Toggle from "../components/inputs/Toggle.svelte";

  // these ones live on the layout + background pages instead
  const elsewhere = ["templates", "customStyles", "topTabs", "collapseSidebar", "backgrounds", "changeLogo", "hidePfp"];
  const extras = plugins.filter((p) => !elsewhere.includes(p.meta.id));
  const tweakGroups = [
    { title: "Corners", ids: ["roundedCorners", "roundButtons", "roundTiles"] },
    { title: "Top bar", ids: ["pillSearch", "roundPhoto"] },
    { title: "Teacher content", ids: ["repaintContent"] },
    { title: "Hide clutter", ids: ["hidePwaPrompt"] },
  ].map((g) => ({ ...g, items: snippets.filter((s) => g.ids.includes(s.meta.id)) }));

  let showModal = $state(false);
  let components: Record<string, Component> = $state({});
  let selected: PluginInstance | undefined = $state();
  let Menu = $derived(selected ? components[selected.meta.id] : undefined);

  onMount(async () => {
    for (const plugin of extras) {
      if (!plugin.settings) continue;
      components[plugin.meta.id] = (await import(`@/entrypoints/plugins/${plugin.meta.id}/Menu.svelte`)).default;
    }
  });
</script>

<Section
  id="extras-toggle"
  title="Handy extras"
  description="Small helpers for the timetable and pages."
  bind:checked={globalSettings.state.plugins}>
  {#each extras as plugin (plugin.meta.id)}
    <div class="group my-1.5">
      <Toggle
        id={plugin.meta.id}
        text={plugin.meta.name}
        description={plugin.meta.description}
        bind:checked={plugin.toggle.state.toggle}
        size="small">
        {#if plugin.settings && components[plugin.meta.id]}
          <button
            class="small shrink-0 bg-ctp-surface0 text-ctp-subtext0 hover:bg-(--ctp-accent)/25 hover:text-ctp-text"
            title="{plugin.meta.name} options"
            onclick={() => {
              selected = plugin;
              showModal = true;
            }}><Settings size={18} /></button>
        {/if}
      </Toggle>
    </div>
  {/each}
</Section>

<Section
  id="tweaks-toggle"
  title="Style tweaks"
  description="Small changes to how Schoolbox looks. Each one says exactly what it changes, so turn on only what you like."
  bind:checked={globalSettings.state.snippets}>
  {#each tweakGroups as group (group.title)}
    <h4 class="mt-2 text-xs font-semibold tracking-wide text-(--ctp-accent) uppercase">{group.title}</h4>
    {#each group.items as snippet (snippet.meta.id)}
      <div class="group my-1">
        <Toggle
          id={snippet.meta.id}
          text={snippet.meta.name}
          description={snippet.meta.description}
          bind:checked={snippet.toggle.state.toggle}
          size="small" />
      </div>
    {/each}
  {/each}
</Section>

{#if selected && Menu}
  <Modal bind:showModal>
    {#snippet header()}
      <h2 class="mb-4 text-xl">{selected?.meta.name}</h2>
    {/snippet}
    <Menu settings={selected.settings} />
  </Modal>
{/if}
