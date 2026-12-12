<script lang="ts">
  import { plugins } from "@/entrypoints/plugins.content";
  import { snippets } from "@/entrypoints/snippets.content";
  import SidebarMenu from "@/entrypoints/plugins/collapseSidebar/Menu.svelte";
  import type { Settings as SidebarSettings } from "@/entrypoints/plugins/collapseSidebar";
  import LogoMenu from "@/entrypoints/plugins/changeLogo/Menu.svelte";
  import type { Settings as LogoSettings } from "@/entrypoints/plugins/changeLogo";
  import TabsMenu from "@/entrypoints/plugins/topTabs/Menu.svelte";
  import type { Settings as TabsSettings } from "@/entrypoints/plugins/topTabs";
  import Section from "../components/Section.svelte";

  const get = (id: string) => plugins.find((p) => p.meta.id === id)!;
  const tabs = get("topTabs");
  const sidebar = get("collapseSidebar");
  const logo = get("changeLogo");
  const pfp = snippets.find((s) => s.meta.id === "hidePfp")!;
</script>

<Section
  id="tabs-toggle"
  title="Top tabs"
  description="Tap the eye to hide a tab, type to rename it, and use the arrows to reorder."
  bind:checked={tabs.toggle.state.toggle}>
  <TabsMenu settings={tabs.settings as TabsSettings} />
</Section>

<Section
  id="sidebar-toggle"
  title="Fold-away sidebar"
  description="Adds an arrow next to each heading in the left menu (like Navigation). Tap the arrow to fold that section away. The headings still work normally."
  bind:checked={sidebar.toggle.state.toggle}>
  <SidebarMenu settings={sidebar.settings as SidebarSettings} />
</Section>

<Section id="logo-toggle" title="Tint the logo" description={logo.meta.description} bind:checked={logo.toggle.state.toggle}>
  <LogoMenu settings={logo.settings as LogoSettings} />
</Section>

<Section id="pfp-toggle" title="Hide my photo" description={pfp.meta.description} bind:checked={pfp.toggle.state.toggle} />
