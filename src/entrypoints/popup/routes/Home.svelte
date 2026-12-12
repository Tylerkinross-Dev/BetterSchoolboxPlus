<script lang="ts">
  import { sendMessage } from "@/utils";
  import { AUTHOR_NAME, AUTHOR_URL } from "@/utils/constants";
  import { createProfile, deleteProfile, renameProfile, switchProfile } from "@/utils/profiles";
  import { globalSettings, profiles } from "@/utils/storage";
  import { Check, Pencil, Plus, RotateCcw, Trash2 } from "@lucide/svelte";

  let newName = $state("");
  let editing: string | null = $state(null);
  let editName = $state("");
  let busy = $state(false);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    busy = true;
    try {
      await task();
    } finally {
      busy = false;
    }
  }

  async function saveName(id: string) {
    await renameProfile(id, editName);
    editing = null;
  }

  let profileEntries = $derived(Object.entries(profiles.state.list));
</script>

<!-- the big switch -->
<div class="card items-stretch! gap-2">
  <div class="flex items-center justify-between gap-3">
    <p class="text-lg text-ctp-text">
      {globalSettings.state.global ? "Custom look is on" : "Original Schoolbox"}
    </p>
    <button
      class="lever {globalSettings.state.global ? 'on' : ''}"
      role="switch"
      aria-checked={globalSettings.state.global}
      aria-label="Use custom look"
      onclick={() => (globalSettings.state.global = !globalSettings.state.global)}>
      <span class="knob"></span>
    </button>
  </div>
  <p class="text-sm font-normal! text-ctp-subtext0">
    When turned on, everything you set up in Better Schoolbox+ will apply to SchoolBox. Turn it off to see SchoolBox exactly
    how it normally looks.
  </p>
</div>

<!-- profiles -->
<div class="card mt-3 items-stretch! gap-2">
  <h3 class="text-ctp-text">Profiles</h3>
  <p class="mb-1 text-sm font-normal! text-ctp-subtext0">
    Save different looks and switch between them in one tap. A new profile starts as a copy of the one you're using.
  </p>

  {#each profileEntries as [id, profile] (id)}
    {@const isActive = profiles.state.active === id}
    <div
      class="flex items-center gap-2 rounded-xl px-3 py-2 {isActive
        ? 'bg-(--ctp-accent)/25 outline-2 outline-(--ctp-accent) outline-solid'
        : 'bg-ctp-surface0'}">
      {#if editing === id}
        <input
          class="min-w-0 flex-1 rounded-lg bg-ctp-base px-2 py-1 text-ctp-text"
          bind:value={editName}
          onkeydown={(e) => {
            if (e.key === "Enter") run(() => saveName(id));
            if (e.key === "Escape") editing = null;
          }} />
        <button
          class="small text-ctp-text hover:bg-(--ctp-accent)/25"
          title="Save name"
          onclick={() => run(() => saveName(id))}
          ><Check size={16} /></button>
      {:else}
        <button
          class="flex-1 text-left text-ctp-text"
          disabled={busy}
          onclick={() => run(() => switchProfile(id))}>
          {profile.name}
          {#if isActive}<span class="ml-1 text-xs text-ctp-subtext0">(in use)</span>{/if}
        </button>
        <button
          class="small text-ctp-subtext0 hover:bg-(--ctp-accent)/25"
          title="Rename"
          onclick={() => {
            editing = id;
            editName = profile.name;
          }}><Pencil size={16} /></button>
        {#if profileEntries.length > 1}
          <button
            class="small text-ctp-subtext0 hover:bg-ctp-red hover:text-ctp-crust"
            title="Delete"
            onclick={() => {
              if (confirm(`Delete the profile "${profile.name}"?`)) run(() => deleteProfile(id));
            }}><Trash2 size={16} /></button>
        {/if}
      {/if}
    </div>
  {/each}

  <form
    class="mt-1 flex"
    onsubmit={(e) => {
      e.preventDefault();
      run(async () => {
        await createProfile(newName);
        newName = "";
      });
    }}>
    <input
      class="min-w-0 flex-1 rounded-l-xl bg-ctp-surface0 px-3 py-2 text-ctp-text"
      placeholder="New profile name"
      bind:value={newName} />
    <button class="flex items-center gap-1 rounded-r-xl bg-(--ctp-accent) px-3 text-ctp-crust" type="submit">
      <Plus size={16} /> Add
    </button>
  </form>
</div>

<button
  class="mt-4 flex items-center gap-2 rounded-xl bg-ctp-surface0 px-3 py-1.5 text-sm text-ctp-subtext0 hover:bg-ctp-red hover:text-ctp-crust"
  onclick={async () => {
    if (confirm("Reset everything back to how it was when first installed? This deletes your profiles too.")) {
      await sendMessage({ type: "resetSettings" });
      location.reload();
    }
  }}><RotateCcw size={16} /> Reset everything</button>

<div class="mt-4 flex flex-col items-center gap-1 text-center text-xs text-ctp-overlay1">
  <p>
    Developed By
    <a href={AUTHOR_URL} target="_blank" rel="noopener" class="font-semibold text-(--ctp-accent) hover:underline"
      >{AUTHOR_NAME}</a>
  </p>
  <p>Based on Schooltape by 42willow under GPL-3.0</p>
</div>
