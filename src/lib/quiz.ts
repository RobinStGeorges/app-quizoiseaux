// Logique pure du quiz : aucune dépendance à Firebase ni à Svelte.

import type { MediaIndex } from './medias';
import type { Species } from './species';

export type Mode = 'son' | 'image' | 'mix';
export type Kind = 'son' | 'image';

export const MODES: readonly Mode[] = ['son', 'image', 'mix'];
export const MODE_LABELS: Record<Mode, string> = { son: 'Chants', image: 'Images', mix: 'Mix' };
export const QUESTION_COUNT = 10;
export const CHOICE_COUNT = 4;

export type Rng = () => number;

export interface Question {
  kind: Kind;
  answer: string; // nom latin de la bonne réponse
  choices: string[]; // 4 noms latins, dont la bonne réponse
}

export interface Quiz {
  mode: Mode;
  questions: Question[];
  /** Réponse choisie pour chaque question déjà jouée (nom latin). */
  picks: string[];
  /** Temps de réflexion cumulé (ms), pauses de correction exclues. */
  elapsedMs: number;
}

/** Type de chaque question : mix = image, son, image, son… */
export function kindsFor(mode: Mode, n = QUESTION_COUNT): Kind[] {
  return Array.from({ length: n }, (_, i) => (mode === 'mix' ? (i % 2 === 0 ? 'image' : 'son') : mode));
}

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Espèces jouables pour un type de question (celles dont on a le média). */
export function playable(species: readonly Species[], medias: MediaIndex, kind: Kind): Species[] {
  return species.filter((s) => medias[s.latin]?.[kind]);
}

/** Vrai si le mode a assez d'espèces pour une partie complète sans répéter d'oiseau. */
export function canPlay(mode: Mode, species: readonly Species[], medias: MediaIndex): boolean {
  return buildQuiz(mode, species, medias, () => 0) !== null;
}

/**
 * 3 mauvaises réponses : 2 du même milieu si possible (pour que ce ne soit pas trop facile),
 * le reste au hasard parmi toutes les espèces.
 */
export function pickDistractors(answer: Species, species: readonly Species[], rng: Rng): Species[] {
  const others = species.filter((s) => s.latin !== answer.latin);
  const same = shuffle(
    others.filter((s) => s.groupe === answer.groupe),
    rng,
  ).slice(0, CHOICE_COUNT - 2);
  const rest = shuffle(
    others.filter((s) => !same.includes(s)),
    rng,
  ).slice(0, CHOICE_COUNT - 1 - same.length);
  return [...same, ...rest];
}

/** Prépare une partie de 10 questions, chaque oiseau n'étant à deviner qu'une fois. Null si pas assez de médias. */
export function buildQuiz(mode: Mode, species: readonly Species[], medias: MediaIndex, rng: Rng): Quiz | null {
  if (species.length < CHOICE_COUNT) return null;
  const kinds = kindsFor(mode);
  const used = new Set<string>();
  const questions: Question[] = [];
  // Les questions « son » d'abord : ce sont les médias les plus rares.
  const order = kinds.map((k, i) => ({ k, i })).sort((a, b) => (a.k === b.k ? a.i - b.i : a.k === 'son' ? -1 : 1));
  const slots: (Question | undefined)[] = [];
  for (const { k, i } of order) {
    const pool = playable(species, medias, k).filter((s) => !used.has(s.latin));
    if (pool.length === 0) return null;
    const answer = pool[Math.floor(rng() * pool.length)] ?? pool[0];
    used.add(answer.latin);
    const choices = shuffle([answer, ...pickDistractors(answer, species, rng)], rng).map((s) => s.latin);
    slots[i] = { kind: k, answer: answer.latin, choices };
  }
  for (const q of slots) if (q) questions.push(q);
  return { mode, questions, picks: [], elapsedMs: 0 };
}

export function current(quiz: Quiz): Question | null {
  return quiz.questions[quiz.picks.length] ?? null;
}

export function isOver(quiz: Quiz): boolean {
  return quiz.picks.length >= quiz.questions.length;
}

/** Enregistre la réponse à la question en cours (ignorée si la partie est finie ou le choix invalide). */
export function answer(quiz: Quiz, pick: string, thinkMs: number): Quiz {
  const q = current(quiz);
  if (!q || !q.choices.includes(pick)) return quiz;
  return { ...quiz, picks: [...quiz.picks, pick], elapsedMs: quiz.elapsedMs + Math.max(0, Math.round(thinkMs)) };
}

export function goodCount(quiz: Quiz): number {
  return quiz.picks.filter((p, i) => quiz.questions[i]?.answer === p).length;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${String(r).padStart(2, '0')}` : `${m} min`;
}

export function verdict(good: number): string {
  if (good === QUESTION_COUNT) return 'Parfait, un vrai ornithologue !';
  if (good >= 8) return 'Très belle oreille et bon œil !';
  if (good >= 5) return 'Pas mal du tout !';
  if (good >= 2) return 'Ça viendra en jouant !';
  return 'Les oiseaux t’ont bien eu…';
}
