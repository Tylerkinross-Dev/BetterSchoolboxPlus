<script lang="ts">
  import { plugins } from "@/entrypoints/plugins.content";
  import BackgroundMenu from "@/entrypoints/plugins/backgrounds/Menu.svelte";
  import type { Settings } from "@/entrypoints/plugins/backgrounds";
  import Section from "../components/Section.svelte";

  const bg = plugins.find((p) => p.meta.id === "backgrounds")!;
</script>

<Section
  id="bg-toggle"
  title="Background"
  description="Put your own picture or a gentle animation behind Schoolbox."
  bind:checked={bg.toggle.state.toggle}>
  <BackgroundMenu settings={bg.settings as Settings} />
</Section>
