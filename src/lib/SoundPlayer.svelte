<script lang="ts">
  // Gros bouton lecture/pause pour un chant. Lance la lecture tout seul si `autoplay`
  // (le navigateur l'autorise car la partie a démarré par un appui de l'utilisateur).
  import { onMount } from 'svelte';

  let { src, autoplay = false, label = 'Écouter le chant' }: { src: string; autoplay?: boolean; label?: string } =
    $props();

  let audio: HTMLAudioElement | undefined = $state();
  let playing = $state(false);
  let failed = $state(false);

  function toggle() {
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    audio.currentTime = audio.ended ? 0 : audio.currentTime;
    audio.play().catch(() => (failed = true));
  }

  onMount(() => {
    if (autoplay) audio?.play().catch(() => {});
    return () => audio?.pause();
  });
</script>

<div class="sound">
  <audio
    bind:this={audio}
    {src}
    preload="auto"
    onplay={() => ((playing = true), (failed = false))}
    onpause={() => (playing = false)}
    onended={() => (playing = false)}
    onerror={() => (failed = true)}
  ></audio>
  <button class="play" class:playing type="button" onclick={toggle} aria-label={playing ? 'Pause' : label}>
    <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
  </button>
  <span class="fc-muted">{playing ? 'Lecture…' : label}</span>
  {#if failed}<p class="fc-error">Impossible de lire ce chant (vérifie le volume ou la connexion).</p>{/if}
</div>

<style>
  .sound {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0;
  }
  .play {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    border: none;
    font-size: 2rem;
    color: var(--fc-primary-text);
    background: var(--fc-primary);
    box-shadow: var(--fc-shadow);
    cursor: pointer;
  }
  .play.playing {
    animation: pulse 1.2s ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      transform: scale(1.06);
    }
  }
  p {
    margin: 0;
    text-align: center;
  }
</style>
