<script lang="ts">
  import { onMount } from 'svelte';
  import { session } from 'famille-core';
  import { registerSW } from 'virtual:pwa-register';
  import Gate from './lib/Gate.svelte';
  import Home from './lib/Home.svelte';
  import Play, { type EndInfo } from './lib/Play.svelte';
  import Credits from './lib/Credits.svelte';
  import mediasJson from './data/medias.json';
  import { parseMediaIndex } from './lib/medias';
  import { SPECIES } from './lib/species';
  import { answer, buildQuiz, canPlay, goodCount, isOver, MODES, type Mode, type Quiz } from './lib/quiz';
  import { leaderboard, rankOf, type Bests, type PlayerRecord } from './lib/records';
  import { startRecordSync, watchFamilyBoard, type RecordSync } from './lib/cloud';

  const medias = parseMediaIndex(mediasJson);
  const playable = Object.fromEntries(MODES.map((m) => [m, canPlay(m, SPECIES, medias)])) as Record<Mode, boolean>;
  const hasMedia = Object.keys(medias).length > 0;

  // ---------- Navigation par #/… ----------
  type Route = 'accueil' | 'partie' | 'credits';
  const parseHash = (): Route => {
    const head = location.hash.replace(/^#\/?/, '').split('/')[0];
    return head === 'partie' || head === 'credits' ? head : 'accueil';
  };
  let route = $state<Route>(parseHash());
  const go = (r: Route) => {
    location.hash = r === 'accueil' ? '#/' : `#/${r}`;
  };

  // ---------- Partie en cours (non sauvegardée : une partie dure 2 minutes) ----------
  let quiz = $state.raw<Quiz | null>(null);
  let endInfo = $state.raw<EndInfo | null>(null);
  let playId = $state(0);

  // ---------- Session, records et classement ----------
  let myBest = $state.raw<Bests>({});
  let records = $state.raw<PlayerRecord[]>([]);
  let members = $state.raw<Map<string, string> | null>(null);
  let boardLoading = $state(true);
  let boardError = $state('');
  let cloudError = $state('');
  let boardMode = $state<Mode>('mix');
  let sync: RecordSync | null = null;

  const ready = $derived($session.status === 'ready' ? $session : null);
  const uid = $derived(ready?.user.uid ?? '');
  const familyId = $derived(ready?.familyId ?? '');
  const displayName = $derived(ready?.displayName ?? '');

  $effect(() => {
    if (!uid || !familyId) return;
    const s = startRecordSync({
      uid,
      displayName,
      currentFamilyId: familyId,
      onBest: (b) => (myBest = b),
      onError: (m) => (cloudError = m),
    });
    sync = s;
    return () => {
      s.stop();
      if (sync === s) sync = null;
    };
  });

  $effect(() => {
    if (!familyId) return;
    boardLoading = true;
    boardError = '';
    records = [];
    members = null;
    return watchFamilyBoard(
      familyId,
      (r, m) => {
        records = r;
        members = m;
        boardLoading = false;
      },
      (m) => {
        boardError = m;
        boardLoading = false;
      },
    );
  });

  const homeBoard = $derived(leaderboard(records, boardMode, members));
  const finalRank = $derived(quiz && isOver(quiz) ? rankOf(leaderboard(records, quiz.mode, members), uid) : 0);
  const shownEnd = $derived(endInfo ? { ...endInfo, rank: finalRank } : null);

  // ---------- Actions ----------
  function start(mode: Mode) {
    const q = buildQuiz(mode, SPECIES, medias, Math.random);
    if (!q) return;
    quiz = q;
    endInfo = null;
    playId += 1;
    boardMode = mode;
    go('partie');
  }

  function onanswer(pick: string, thinkMs: number) {
    if (!quiz) return;
    const before = quiz;
    quiz = answer(quiz, pick, thinkMs);
    if (!isOver(before) && isOver(quiz)) {
      const score = { good: goodCount(quiz), ms: quiz.elapsedMs, at: Date.now() };
      const previous = myBest[quiz.mode];
      const improved = sync ? sync.recordGame(quiz.mode, score) : false;
      endInfo = { improved, previous, rank: 0 };
    }
  }

  function home() {
    quiz = null;
    go('accueil');
  }

  // ---------- Bandeaux : mise à jour et hors connexion ----------
  let needRefresh = $state(false);
  let online = $state(navigator.onLine);
  let updateSW: ((reload?: boolean) => Promise<void>) | null = null;

  onMount(() => {
    const onHash = () => (route = parseHash());
    const onOnline = () => (online = true);
    const onOffline = () => (online = false);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    updateSW = registerSW({ onNeedRefresh: () => (needRefresh = true) });
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  });

  $effect(() => {
    if (route === 'partie' && !quiz) go('accueil');
  });
</script>

{#if needRefresh}
  <div class="banner" role="status">
    <span>Nouvelle version disponible</span>
    <button class="fc-btn fc-btn-primary" onclick={() => updateSW?.(true)}>Mettre à jour</button>
  </div>
{/if}
{#if !online}
  <div class="banner offline" role="status">Hors connexion · tes scores partiront au retour du réseau</div>
{/if}
{#if cloudError}
  <div class="banner" role="alert">
    <span class="fc-error">{cloudError}</span>
    <button class="fc-btn" onclick={() => (cloudError = '')}>OK</button>
  </div>
{/if}

{#if $session.status !== 'ready'}
  <Gate status={$session.status} />
{:else if route === 'credits'}
  <Credits {medias} onhome={() => go('accueil')} />
{:else if route === 'partie' && quiz}
  {#key playId}
    <Play {quiz} {medias} endInfo={shownEnd} {onanswer} onreplay={() => start(quiz?.mode ?? 'mix')} onhome={home} />
  {/key}
{:else}
  <Home
    familyName={$session.familyName}
    {playable}
    {hasMedia}
    board={homeBoard}
    {boardMode}
    {boardLoading}
    {boardError}
    myUid={uid}
    onplay={start}
    onboardmode={(m) => (boardMode = m)}
  />
{/if}
