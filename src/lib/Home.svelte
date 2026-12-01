<script lang="ts">
  import Leaderboard from './Leaderboard.svelte';
  import { MODE_LABELS, type Mode } from './quiz';
  import type { LeaderboardEntry } from './records';

  let {
    familyName,
    playable,
    hasMedia,
    board,
    boardMode,
    boardLoading,
    boardError,
    myUid,
    onplay,
    onboardmode,
  }: {
    familyName: string;
    playable: Record<Mode, boolean>;
    hasMedia: boolean;
    board: LeaderboardEntry[];
    boardMode: Mode;
    boardLoading: boolean;
    boardError: string;
    myUid: string;
    onplay: (m: Mode) => void;
    onboardmode: (m: Mode) => void;
  } = $props();

  const BUTTONS: { mode: Mode; icon: string; hint: string }[] = [
    { mode: 'son', icon: '🎧', hint: 'Reconnais l’oiseau à son chant' },
    { mode: 'image', icon: '🖼️', hint: 'Reconnais l’oiseau sur la photo' },
    { mode: 'mix', icon: '🔀', hint: 'Une photo, puis un chant, en alternance' },
  ];
</script>

<div class="page">
  <div class="topbar">
    <a class="link-btn" href="/">← Portail</a>
    <span class="chip">{familyName}</span>
  </div>

  <div class="title">
    <div class="logo" aria-hidden="true">🐦</div>
    <h1>Quiz Oiseaux</h1>
    <p class="fc-muted">10 questions · 4 propositions · un seul bon oiseau</p>
  </div>

  {#if !hasMedia}
    <div class="fc-card stack">
      <p><strong>Les photos et les chants ne sont pas encore installés.</strong></p>
      <p class="fc-muted">Lance <code>npm run medias</code> dans le dossier de l’app, puis redéploie.</p>
    </div>
  {/if}

  <div class="stack">
    {#each BUTTONS as b (b.mode)}
      <button class="mode-btn" type="button" disabled={!playable[b.mode]} onclick={() => onplay(b.mode)}>
        <span class="icon" aria-hidden="true">{b.icon}</span>
        <span class="txt">
          <span class="name">Jouer · {MODE_LABELS[b.mode]}</span>
          <span class="hint">{playable[b.mode] ? b.hint : 'Pas assez de médias pour ce mode'}</span>
        </span>
      </button>
    {/each}
  </div>

  <Leaderboard
    entries={board}
    mode={boardMode}
    loading={boardLoading}
    error={boardError}
    {myUid}
    onmode={onboardmode}
  />

  <a class="credits" href="#/credits">Crédits des photos et des chants</a>
</div>

<style>
  .logo {
    font-size: 3rem;
    line-height: 1;
  }
  .mode-btn {
    display: flex;
    align-items: center;
    gap: 0.9rem;
    width: 100%;
    min-height: 76px;
    padding: 0.7rem 1rem;
    font: inherit;
    text-align: left;
    color: var(--fc-primary-text);
    background: var(--fc-primary);
    border: none;
    border-radius: var(--fc-radius);
    box-shadow: var(--fc-shadow);
    cursor: pointer;
  }
  .mode-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .icon {
    font-size: 2rem;
  }
  .txt {
    display: flex;
    flex-direction: column;
  }
  .name {
    font-size: 1.2rem;
    font-weight: 700;
  }
  .hint {
    font-size: 0.92rem;
    opacity: 0.9;
  }
  .credits {
    align-self: center;
    min-height: 48px;
    display: inline-flex;
    align-items: center;
    color: var(--fc-muted);
  }
  p {
    margin: 0;
  }
</style>
