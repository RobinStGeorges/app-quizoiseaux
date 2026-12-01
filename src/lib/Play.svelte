<script module lang="ts">
  import type { Score } from './records';
  export interface EndInfo {
    improved: boolean;
    previous: Score | undefined;
    rank: number;
  }
</script>

<script lang="ts">
  // Une partie : question, 4 propositions, correction, puis résultat après la 10e question.
  import { onMount } from 'svelte';
  import BirdPhoto from './BirdPhoto.svelte';
  import SoundPlayer from './SoundPlayer.svelte';
  import { mediaUrl, type MediaIndex } from './medias';
  import { BY_LATIN } from './species';
  import { formatDuration, goodCount, MODE_LABELS, QUESTION_COUNT, verdict, type Quiz } from './quiz';

  let {
    quiz,
    medias,
    endInfo,
    onanswer,
    onreplay,
    onhome,
    now = () => performance.now(),
  }: {
    quiz: Quiz;
    medias: MediaIndex;
    endInfo: EndInfo | null;
    onanswer: (pick: string, thinkMs: number) => void;
    onreplay: () => void;
    onhome: () => void;
    now?: () => number;
  } = $props();

  /** Question affichée (peut être en retard d'une sur les réponses : écran de correction). */
  let shown = $state(0);
  let startedAt = 0;
  onMount(() => (startedAt = now()));

  const finished = $derived(shown >= quiz.questions.length);
  const q = $derived(quiz.questions[shown]);
  const pick = $derived(quiz.picks[shown]);
  const revealed = $derived(pick !== undefined);
  const media = $derived(q ? medias[q.answer] : undefined);
  const nameOf = (latin: string) => BY_LATIN.get(latin)?.nom ?? latin;
  const good = $derived(goodCount(quiz));

  function choose(latin: string) {
    if (revealed) return;
    onanswer(latin, now() - startedAt);
  }
  function next() {
    shown += 1;
    startedAt = now();
  }
  function stateOf(latin: string): 'good' | 'bad' | 'off' | '' {
    if (!revealed || !q) return '';
    if (latin === q.answer) return 'good';
    if (latin === pick) return 'bad';
    return 'off';
  }
</script>

<div class="page">
  <div class="topbar">
    <button class="link-btn" type="button" onclick={onhome}>← Accueil</button>
    <span class="chip">{MODE_LABELS[quiz.mode]}</span>
  </div>

  {#if !finished && q}
    <div class="progress" aria-label={`Question ${shown + 1} sur ${QUESTION_COUNT}`}>
      {#each quiz.questions as _, i (i)}
        <span
          class="dot"
          class:now={i === shown}
          class:ok={quiz.picks[i] !== undefined && quiz.picks[i] === quiz.questions[i].answer}
          class:ko={quiz.picks[i] !== undefined && quiz.picks[i] !== quiz.questions[i].answer}
        ></span>
      {/each}
    </div>
    <h1 class="question">
      Question {shown + 1}/{QUESTION_COUNT} ·
      {q.kind === 'son' ? 'Quel oiseau chante ?' : 'Quel est cet oiseau ?'}
    </h1>

    {#key shown}
      {#if q.kind === 'image' && media?.image}
        <BirdPhoto src={mediaUrl(media.image)} alt="Oiseau à reconnaître" />
      {:else if q.kind === 'son' && media?.son}
        <div class="fc-card"><SoundPlayer src={mediaUrl(media.son)} autoplay /></div>
      {/if}
    {/key}

    <div class="choices">
      {#each q.choices as latin (latin)}
        <button
          type="button"
          class="choice {stateOf(latin)}"
          disabled={revealed && stateOf(latin) === 'off'}
          aria-disabled={revealed}
          onclick={() => choose(latin)}
        >
          {nameOf(latin)}
          {#if stateOf(latin) === 'good'}<span aria-label="bonne réponse"> ✓</span>{/if}
          {#if stateOf(latin) === 'bad'}<span aria-label="mauvaise réponse"> ✗</span>{/if}
        </button>
      {/each}
    </div>

    {#if revealed}
      <div class="fc-card reveal" role="status">
        <p class="verdict" class:ok={pick === q.answer}>
          {pick === q.answer ? 'Bravo !' : 'Raté…'} C’était le <strong>{nameOf(q.answer)}</strong>.
        </p>
        <div class="reveal-body">
          {#if q.kind === 'son' && media?.image}
            <BirdPhoto src={mediaUrl(media.image)} alt={nameOf(q.answer)} small />
          {/if}
          {#if q.kind === 'image' && media?.son}
            <SoundPlayer src={mediaUrl(media.son)} label="Écouter son chant" />
          {/if}
        </div>
        <button class="fc-btn fc-btn-primary fc-btn-block" type="button" onclick={next}>
          {shown + 1 >= QUESTION_COUNT ? 'Voir le résultat' : 'Question suivante'}
        </button>
      </div>
    {/if}
  {:else}
    <div class="fc-card result center">
      <p class="big">{good}/{QUESTION_COUNT}</p>
      <p class="verdict">{verdict(good)}</p>
      <p class="fc-muted">Temps de réflexion : {formatDuration(quiz.elapsedMs)}</p>
      {#if endInfo?.improved}
        <p class="record">🏆 Nouveau record personnel{endInfo.rank ? ` · ${endInfo.rank}e de la famille` : ''} !</p>
      {:else if endInfo?.previous}
        <p class="fc-muted">
          Ton record : {endInfo.previous.good}/{QUESTION_COUNT} en {formatDuration(endInfo.previous.ms)}
        </p>
      {/if}
    </div>

    <ol class="recap fc-card">
      {#each quiz.questions as item, i (i)}
        <li class:ok={quiz.picks[i] === item.answer}>
          <span aria-hidden="true">{item.kind === 'son' ? '🎧' : '🖼️'}</span>
          <span class="rname">{nameOf(item.answer)}</span>
          <span>{quiz.picks[i] === item.answer ? '✓' : `✗ ${nameOf(quiz.picks[i] ?? '')}`}</span>
        </li>
      {/each}
    </ol>

    <div class="row-btns">
      <button class="fc-btn" type="button" onclick={onhome}>Accueil</button>
      <button class="fc-btn fc-btn-primary grow" type="button" onclick={onreplay}>Rejouer</button>
    </div>
  {/if}
</div>

<style>
  .progress {
    display: flex;
    gap: 0.35rem;
    justify-content: center;
  }
  .dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--fc-border);
  }
  .dot.now {
    outline: 2px solid var(--fc-primary);
    outline-offset: 2px;
  }
  .dot.ok {
    background: var(--qo-good);
  }
  .dot.ko {
    background: var(--qo-bad);
  }
  .question {
    font-size: 1.15rem;
    text-align: center;
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .choice {
    min-height: 64px;
    padding: 0.5rem 0.6rem;
    font: inherit;
    font-weight: 600;
    line-height: 1.2;
    color: var(--fc-text);
    background: var(--fc-surface);
    border: 2px solid var(--fc-border);
    border-radius: 14px;
    cursor: pointer;
  }
  .choice.good {
    color: var(--qo-good-text);
    background: var(--qo-good-soft);
    border-color: var(--qo-good);
  }
  .choice.bad {
    color: var(--qo-bad-text);
    background: var(--qo-bad-soft);
    border-color: var(--qo-bad);
  }
  .choice.off {
    opacity: 0.5;
  }
  .reveal {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .reveal-body {
    display: flex;
    justify-content: center;
  }
  .reveal-body:empty {
    display: none;
  }
  .verdict {
    margin: 0;
    font-size: 1.05rem;
  }
  .verdict.ok {
    color: var(--qo-good);
  }
  .result p {
    margin: 0.25rem 0;
  }
  .big {
    font-size: 3rem;
    font-weight: 800;
    color: var(--fc-primary);
  }
  .record {
    font-weight: 700;
  }
  .recap {
    list-style: none;
    margin: 0;
    padding: 0.4rem 1rem;
  }
  .recap li {
    display: flex;
    gap: 0.5rem;
    padding: 0.45rem 0;
    border-top: 1px solid var(--fc-border);
    color: var(--qo-bad);
  }
  .recap li:first-child {
    border-top: none;
  }
  .recap li.ok {
    color: var(--qo-good);
  }
  .rname {
    flex: 1;
    color: var(--fc-text);
  }
  .recap li > span:last-child {
    max-width: 50%;
    text-align: right;
    font-size: 0.92rem;
  }
</style>
