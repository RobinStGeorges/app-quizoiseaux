<script lang="ts">
  import { formatDuration, MODE_LABELS, MODES, QUESTION_COUNT, type Mode } from './quiz';
  import type { LeaderboardEntry } from './records';

  let {
    entries,
    mode,
    loading,
    error,
    myUid,
    onmode,
  }: {
    entries: LeaderboardEntry[];
    mode: Mode;
    loading: boolean;
    error: string;
    myUid: string;
    onmode: (m: Mode) => void;
  } = $props();

  const top = $derived(entries.slice(0, 5));
</script>

<section class="fc-card board" aria-labelledby="lb-title">
  <h2 id="lb-title">Classement de la famille</h2>
  <div class="seg" role="group" aria-label="Mode du classement">
    {#each MODES as m (m)}
      <button type="button" aria-pressed={m === mode} onclick={() => onmode(m)}>{MODE_LABELS[m]}</button>
    {/each}
  </div>
  {#if error}
    <p class="fc-error">{error}</p>
  {:else if loading}
    <p class="fc-muted">Chargement du classement…</p>
  {:else if top.length === 0}
    <p class="fc-muted">Termine une partie « {MODE_LABELS[mode]} » pour ouvrir le classement.</p>
  {:else}
    <ol>
      {#each top as e, i (e.uid)}
        <li class:me={e.uid === myUid}>
          <span class="name">{i + 1}. {e.name}</span>
          <span class="score">{e.good}/{QUESTION_COUNT} · {formatDuration(e.ms)}</span>
        </li>
      {/each}
    </ol>
  {/if}
</section>

<style>
  .board {
    padding: 0.9rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  h2 {
    font-size: 1.05rem;
  }
  p {
    margin: 0.3rem 0;
  }
  .seg button {
    min-height: 44px;
    font-size: 0.95rem;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.4rem 0;
    border-top: 1px solid var(--fc-border);
  }
  li:first-child {
    border-top: none;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .score {
    flex: none;
    color: var(--fc-muted);
  }
  .me .name {
    color: var(--fc-primary);
    font-weight: 700;
  }
</style>
