<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    title: string;
    description?: string;
    checked?: boolean;
    id: string;
    children?: Snippet;
  }

  let { title, description = "", checked = $bindable(), id, children }: Props = $props();
  let hasToggle = checked !== undefined;
</script>

<section class="card mb-3 items-stretch! gap-2 p-4!">
  <div class="flex items-start justify-between gap-3">
    <div>
      <h3 class="text-base! font-semibold text-ctp-text">{title}</h3>
      {#if description}<p class="mt-0.5 text-sm font-normal! text-ctp-subtext0">{description}</p>{/if}
    </div>
    {#if hasToggle}
      <label class="group relative mt-1 shrink-0 cursor-pointer" for={id}>
        <input {id} type="checkbox" class="peer sr-only" bind:checked aria-label={title} />
        <span class="slider small"></span>
      </label>
    {/if}
  </div>
  {#if children && (!hasToggle || checked)}
    <div class="mt-1 flex flex-col">
      {@render children()}
    </div>
  {/if}
</section>
