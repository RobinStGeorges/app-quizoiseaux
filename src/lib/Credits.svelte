<script lang="ts">
  import type { Media, MediaIndex } from './medias';
  import { SPECIES } from './species';

  let { medias, onhome }: { medias: MediaIndex; onhome: () => void } = $props();
  const rows = $derived(SPECIES.filter((s) => medias[s.latin]));
</script>

{#snippet line(kind: string, m: Media | undefined)}
  {#if m}
    <li>
      {kind} : {m.auteur}{m.licence ? ` · ${m.licence}` : ''}
      {#if m.source}· <a href={m.source} target="_blank" rel="noopener">source</a>{/if}
    </li>
  {/if}
{/snippet}

<div class="page">
  <div class="topbar">
    <button class="link-btn" type="button" onclick={onhome}>← Accueil</button>
  </div>
  <h1>Crédits</h1>
  <p class="fc-muted">
    Photos et enregistrements sous licence libre, issus de Wikimedia Commons (dont de nombreux enregistrements
    Xeno-canto). Merci à leurs auteurs !
  </p>
  {#if rows.length === 0}
    <p class="fc-muted">Aucun média installé pour l’instant.</p>
  {/if}
  {#each rows as s (s.latin)}
    <section class="fc-card">
      <h2>{s.nom} <span class="fc-muted latin">{s.latin}</span></h2>
      <ul>
        {@render line('Photo', medias[s.latin]?.image)}
        {@render line('Chant', medias[s.latin]?.son)}
      </ul>
    </section>
  {/each}
</div>

<style>
  h1 {
    font-size: 1.5rem;
  }
  h2 {
    font-size: 1rem;
  }
  .latin {
    font-style: italic;
    font-weight: 400;
  }
  ul {
    margin: 0.3rem 0 0;
    padding-left: 1.1rem;
    font-size: 0.92rem;
    overflow-wrap: anywhere;
  }
  section {
    padding: 0.7rem 1rem;
  }
</style>
