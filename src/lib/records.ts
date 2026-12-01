// Records et classement : fonctions pures, testées sans Firebase.
//
// Stockage : families/{familyId}/apps/quizoiseaux/records/{uid}
//   { displayName, best: { "son": { good, ms, at }, "image": …, "mix": … }, updatedAt }
// Un document par personne et par famille. Comme pour Mastermind, le record d'une personne
// est recopié dans toutes ses familles.

import { MODES, type Mode } from './quiz';

export interface Score {
  good: number; // bonnes réponses sur 10
  ms: number; // temps de réflexion total
  at: number; // date de la partie (ms depuis 1970)
}

export type Bests = Partial<Record<Mode, Score>>;

export interface PlayerRecord {
  uid: string;
  displayName: string;
  best: Bests;
}

export interface LeaderboardEntry {
  uid: string;
  name: string;
  good: number;
  ms: number;
}

const isMode = (k: string): k is Mode => (MODES as readonly string[]).includes(k);

/** Vrai si `a` est strictement meilleur que `b` : plus de bonnes réponses, puis plus rapide. */
export function isBetter(a: Score, b: Score | undefined): boolean {
  if (!b) return true;
  if (a.good !== b.good) return a.good > b.good;
  return a.ms < b.ms;
}

function parseScore(raw: unknown): Score | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const good = Number(o.good);
  const ms = Number(o.ms);
  if (!Number.isInteger(good) || good < 0 || good > 100 || !Number.isFinite(ms) || ms < 0) return undefined;
  const at = Number(o.at);
  return { good, ms, at: Number.isFinite(at) ? at : 0 };
}

/** Lecture tolérante d'un document de record (champs manquants ou abîmés ignorés). */
export function parseRecord(uid: string, data: unknown): PlayerRecord {
  const o = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const best: Bests = {};
  const rawBest = o.best && typeof o.best === 'object' ? (o.best as Record<string, unknown>) : {};
  for (const [key, value] of Object.entries(rawBest)) {
    const score = parseScore(value);
    if (isMode(key) && score) best[key] = score;
  }
  return { uid, displayName: typeof o.displayName === 'string' ? o.displayName : '', best };
}

/** Meilleur score par mode, toutes familles confondues. */
export function mergeBests(list: Bests[]): Bests {
  const out: Bests = {};
  for (const bests of list) {
    for (const mode of MODES) {
      const score = bests[mode];
      if (score && isBetter(score, out[mode])) out[mode] = score;
    }
  }
  return out;
}

/** Les records de `current` à améliorer pour rejoindre `merged` (vide = rien à écrire). */
export function improvements(current: Bests, merged: Bests): Bests {
  const out: Bests = {};
  for (const mode of MODES) {
    const score = merged[mode];
    if (score && isBetter(score, current[mode])) out[mode] = score;
  }
  return out;
}

/**
 * Classement complet d'une famille pour un mode.
 * `members` (uid → nom actuel) écarte les personnes qui ont quitté la famille ;
 * s'il n'est pas encore chargé (null), tout le monde est affiché.
 */
export function leaderboard(
  records: PlayerRecord[],
  mode: Mode,
  members: Map<string, string> | null,
): LeaderboardEntry[] {
  const entries: LeaderboardEntry[] = [];
  for (const r of records) {
    const score = r.best[mode];
    if (!score) continue;
    if (members && !members.has(r.uid)) continue;
    const name = members?.get(r.uid) || r.displayName || 'Sans nom';
    entries.push({ uid: r.uid, name, good: score.good, ms: score.ms });
  }
  entries.sort((a, b) => b.good - a.good || a.ms - b.ms || a.name.localeCompare(b.name, 'fr'));
  return entries;
}

/** Place (à partir de 1) d'une personne dans un classement, ou 0 si absente. */
export function rankOf(entries: LeaderboardEntry[], uid: string): number {
  return entries.findIndex((e) => e.uid === uid) + 1;
}
