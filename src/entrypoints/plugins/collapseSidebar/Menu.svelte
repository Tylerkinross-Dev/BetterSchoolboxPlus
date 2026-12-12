<script lang="ts">
  import Toggle from "@/entrypoints/popup/components/inputs/Toggle.svelte";
  import type { Settings } from ".";

  let { settings }: { settings: Settings } = $props();
</script>

<Toggle
  text="Start folded"
  description="Sections you haven't opened yet start folded away."
  size="small"
  id="startCollapsed"
  bind:checked={settings.startCollapsed.state.toggle} />

<Toggle
  text="Show edit pencils"
  description="Show the little pencil next to My Groups and My Links (used to edit those lists). Hidden by default so the headings line up."
  size="small"
  id="showEditPencils"
  bind:checked={settings.showEditPencils.state.toggle} />

<button
  class="mt-2 rounded-lg bg-ctp-surface0 px-3 py-1 text-xs text-ctp-subtext0 hover:bg-(--ctp-accent)/25"
  onclick={() => (settings.sections.state = { collapsed: {} })}>Forget which sections I folded</button>
