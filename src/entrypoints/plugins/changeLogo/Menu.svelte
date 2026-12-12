<script lang="ts">
  import Toggle from "@/entrypoints/popup/components/inputs/Toggle.svelte";
  import type { LogoStyle, Settings } from ".";

  let { settings }: { settings: Settings } = $props();

  const options: { id: LogoStyle; name: string; description: string }[] = [
    {
      id: "school",
      name: "My school's logo",
      description: "Recolours your school's own logo. If it has a solid background, the Schoolbox mark is used instead.",
    },
    { id: "schoolbox", name: "Schoolbox mark", description: "Always shows the Schoolbox mark in your colour." },
  ];
</script>

<div class="flex flex-col gap-2">
  {#each options as option (option.id)}
    <button
      class="rounded-xl px-3 py-2 text-left text-sm {settings.style.state.value === option.id
        ? 'bg-(--ctp-accent)/30 outline-2 outline-(--ctp-accent) outline-solid'
        : 'bg-ctp-surface0 hover:bg-(--ctp-accent)/20'}"
      onclick={() => (settings.style.state.value = option.id)}>
      <span class="text-ctp-text">{option.name}</span>
      <span class="block text-xs text-ctp-subtext0">{option.description}</span>
    </button>
  {/each}
</div>

<div class="mt-2">
  <Toggle
    text="Use it as the tab icon"
    description="Also shows the tinted logo on the browser tab."
    bind:checked={settings.setAsFavicon.state.toggle}
    size="small"
    id="setAsFavicon" />
</div>
