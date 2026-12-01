// Lien avec Firestore : synchronisation des records et écoute du classement.
// Toute la logique de décision est dans records.ts (fonctions pures testées).

import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { appCollection, toFrenchMessage, watchMembers, watchMyFamilies } from 'famille-core';
import {
  improvements,
  isBetter,
  mergeBests,
  parseRecord,
  type Bests,
  type PlayerRecord,
  type Score,
} from './records';
import type { Mode } from './quiz';

export const APP_ID = 'quizoiseaux';

function recordsCol(familyId: string) {
  return appCollection(familyId, APP_ID, 'records');
}

interface MyDoc {
  best: Bests;
  displayName: string;
  /** Vrai quand le document vient du serveur (et non d'un cache peut-être périmé). */
  confirmed: boolean;
}

export interface RecordSync {
  /** Enregistre une partie terminée. Renvoie vrai si c'est un nouveau record personnel. */
  recordGame(mode: Mode, score: Score): boolean;
  stop(): void;
}

/**
 * Garde le record personnel identique dans toutes les familles de la personne :
 * quand une famille a un record moins bon que le meilleur connu, on le met à jour.
 * Les écritures ne sont jamais attendues (hors connexion, elles partent au retour du réseau).
 */
export function startRecordSync(opts: {
  uid: string;
  displayName: string;
  currentFamilyId: string;
  onBest: (best: Bests) => void;
  onError: (message: string) => void;
}): RecordSync {
  const { uid, displayName, currentFamilyId, onBest, onError } = opts;
  const docs = new Map<string, MyDoc>();
  const unsubs = new Map<string, () => void>();
  let merged: Bests = {};
  let stopped = false;

  const write = (familyId: string, patch: Bests) => {
    const best: Record<string, Score> = {};
    for (const [k, v] of Object.entries(patch)) if (v) best[k] = v;
    setDoc(
      doc(recordsCol(familyId), uid),
      { displayName, best, updatedAt: serverTimestamp() },
      { merge: true },
    ).catch((e) => onError(toFrenchMessage(e)));
  };

  const sync = () => {
    if (stopped) return;
    merged = mergeBests([...docs.values()].map((d) => d.best));
    onBest(merged);
    for (const [familyId, d] of docs) {
      if (!d.confirmed) continue;
      const patch = improvements(d.best, merged);
      if (Object.keys(patch).length > 0 || (displayName && d.displayName !== displayName)) {
        write(familyId, patch);
      }
    }
  };

  const watchFamily = (familyId: string) => {
    if (unsubs.has(familyId)) return;
    const stop = onSnapshot(
      doc(recordsCol(familyId), uid),
      { includeMetadataChanges: true },
      (snap) => {
        const r = parseRecord(uid, snap.data());
        docs.set(familyId, {
          best: r.best,
          displayName: r.displayName,
          confirmed: !snap.metadata.fromCache && !snap.metadata.hasPendingWrites,
        });
        sync();
      },
      () => {
        // Plus d'accès à cette famille : on l'oublie sans bruit.
        docs.delete(familyId);
        sync();
      },
    );
    unsubs.set(familyId, stop);
  };

  const setFamilies = (ids: Set<string>) => {
    ids.add(currentFamilyId);
    for (const [id, stop] of unsubs) {
      if (!ids.has(id)) {
        stop();
        unsubs.delete(id);
        docs.delete(id);
      }
    }
    ids.forEach(watchFamily);
  };

  setFamilies(new Set());
  const stopFamilies = watchMyFamilies(
    (families) => setFamilies(new Set(families.map((f) => f.id))),
    () => {}, // la famille en cours reste suivie
  );

  return {
    recordGame(mode, score) {
      if (!isBetter(score, merged[mode])) return false;
      merged = { ...merged, [mode]: score };
      for (const familyId of unsubs.keys()) write(familyId, { [mode]: score });
      onBest(merged);
      return true;
    },
    stop() {
      stopped = true;
      stopFamilies();
      unsubs.forEach((s) => s());
      unsubs.clear();
    },
  };
}

/** Écoute les records et les membres d'une famille (pour le classement). */
export function watchFamilyBoard(
  familyId: string,
  onData: (records: PlayerRecord[], members: Map<string, string> | null) => void,
  onError: (message: string) => void,
): () => void {
  let records: PlayerRecord[] | null = null;
  let members: Map<string, string> | null = null;
  const emit = () => {
    if (records) onData(records, members);
  };
  const stopRecords = onSnapshot(
    recordsCol(familyId),
    (snap) => {
      records = snap.docs.map((d) => parseRecord(d.id, d.data()));
      emit();
    },
    (e) => onError(toFrenchMessage(e)),
  );
  const stopMembers = watchMembers(
    familyId,
    (list) => {
      members = new Map(list.map((m) => [m.uid, m.displayName]));
      emit();
    },
    () => {
      members = null;
      emit();
    },
  );
  return () => {
    stopRecords();
    stopMembers();
  };
}
