<script lang="ts">
  import { accentList, flavourList, getAccent, getPalette, hslCss } from "@/utils/palette";
  import { globalSettings } from "@/utils/storage";

  import Section from "../components/Section.svelte";

  const greys = flavourList.slice(0, 4);
  const pastels = flavourList.slice(4);

  let accents = $derived(
    accentList.map((id) => ({ id, colour: hslCss(getAccent(globalSettings.state.themeFlavour, id)) })),
  );
</script>

{#snippet swatches(list: typeof flavourList)}
  <div class="grid w-full grid-cols-4 gap-2">
    {#each list as flavour (flavour.id)}
      {@const p = getPalette(flavour.id)}
      <button
        class="flex flex-col items-center gap-1 rounded-xl p-1.5 text-xs text-ctp-text {globalSettings.state
          .themeFlavour === flavour.id
          ? 'bg-(--ctp-accent)/30 outline-2 outline-(--ctp-accent) outline-solid'
          : 'bg-ctp-surface0 hover:bg-(--ctp-accent)/20'}"
        onclick={() => (globalSettings.state.themeFlavour = flavour.id)}>
        <span
          class="flex h-10 w-full items-end gap-1 rounded-lg p-1.5"
          style="background: {hslCss(p.base!)}; border: 1px solid {hslCss(p.surface1!)}">
          <span class="h-2 w-6 rounded" style="background: {hslCss(p.text!)}"></span>
          <span class="h-2 w-3 rounded" style="background: {hslCss(p.surface2!)}"></span>
        </span>
        {flavour.name}
      </button>
    {/each}
  </div>
{/snippet}

<Section
  id="colours-toggle"
  title="Colours"
  description="Repaint Schoolbox in the theme you pick. Switch off to keep Schoolbox's own colours."
  bind:checked={globalSettings.state.themes}>

  <h3 class="mb-2 w-full text-sm! font-medium text-ctp-subtext0">Greys</h3>
  {@render swatches(greys)}

  <h3 class="mt-4 mb-2 w-full text-sm! font-medium text-ctp-subtext0">Pastels</h3>
  {@render swatches(pastels)}

  <h3 class="mt-5 mb-3 w-full text-sm! font-medium text-ctp-subtext0">Highlight colour</h3>
  <div id="palette">
    {#each accents as accent (accent.id)}
      <button
        style="background: {accent.colour}"
        class:current={globalSettings.state.themeAccent === accent.id}
        aria-label={accent.id}
        title={accent.id}
        onclick={() => (globalSettings.state.themeAccent = accent.id)}></button>
    {/each}
  </div>

</Section>
