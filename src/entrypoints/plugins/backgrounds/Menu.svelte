<script lang="ts">
  import Slider from "@/entrypoints/popup/components/inputs/Slider.svelte";
  import { BatteryWarning, ImagePlus, Trash2 } from "@lucide/svelte";
  import type { Settings } from ".";
  import { backgroundStyles } from ".";

  let { settings }: { settings: Settings } = $props();

  let error = $state("");
  let selected = $derived(backgroundStyles.find((s) => s.id === settings.style.state.value));

  // shrink big photos so they load fast + fit in storage (your 40mb phone pic is not welcome)
  async function onFile(e: Event & { currentTarget: HTMLInputElement }) {
    error = "";
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      error = "That file isn't a picture.";
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      settings.image.state.url = canvas.toDataURL("image/jpeg", 0.85);
      settings.style.state.value = "image";
    } catch {
      error = "Couldn't read that picture. Try a JPG or PNG.";
    }
  }
</script>

<div class="grid grid-cols-2 gap-2">
  {#each backgroundStyles as style (style.id)}
    <button
      class="rounded-xl px-3 py-2 text-sm text-ctp-text {settings.style.state.value === style.id
        ? 'bg-(--ctp-accent)/30 outline-2 outline-(--ctp-accent) outline-solid'
        : 'bg-ctp-surface0 hover:bg-(--ctp-accent)/20'}"
      onclick={() => (settings.style.state.value = style.id)}>
      {style.name}
      {#if style.animated}<span class="block text-xs text-ctp-subtext0">animated</span>{/if}
    </button>
  {/each}
</div>

{#if settings.style.state.value === "image"}
  <div class="mt-3 flex items-center gap-2">
    <label
      class="flex cursor-pointer items-center gap-2 rounded-xl bg-(--ctp-accent) px-3 py-2 text-sm font-medium text-ctp-crust hover:opacity-90">
      <ImagePlus size={16} />
      {settings.image.state.url ? "Change picture" : "Choose a picture"}
      <input type="file" accept="image/*" class="hidden" onchange={onFile} />
    </label>
    {#if settings.image.state.url}
      <img src={settings.image.state.url} alt="Your background" class="h-10 w-16 rounded-lg object-cover" />
      <button
        class="small text-ctp-subtext0 hover:bg-ctp-red hover:text-ctp-crust"
        title="Remove picture"
        onclick={() => (settings.image.state.url = "")}><Trash2 size={16} /></button>
    {/if}
  </div>
  {#if error}<p class="mt-2 text-sm text-ctp-red">{error}</p>{/if}
  <Slider
    name="Blur"
    id="bg-blur"
    {...settings.blur.state}
    bind:value={settings.blur.state.value} />
{/if}

<Slider
  name="Fade (keeps text easy to read)"
  id="bg-dim"
  {...settings.dim.state}
  bind:value={settings.dim.state.value} />

{#if selected?.animated || settings.blur.state.value > 0}
  <p class="mt-3 flex gap-2 rounded-xl bg-ctp-yellow/15 p-3 text-sm text-ctp-text">
    <BatteryWarning size={18} class="shrink-0 text-ctp-yellow" />
    Animated and blurred backgrounds keep your computer working, which can drain the battery faster on laptops and
    Chromebooks. Choose a still picture if battery life matters.
  </p>
{/if}
