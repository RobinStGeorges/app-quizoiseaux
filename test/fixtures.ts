import type { MediaIndex } from '../src/lib/medias';
import { SPECIES, slug } from '../src/lib/species';

/** Tous les médias pour toutes les espèces (sauf exceptions). */
export function fullMedias(opts: { noSound?: string[]; noImage?: string[] } = {}): MediaIndex {
  const out: MediaIndex = {};
  for (const s of SPECIES) {
    const m = { auteur: 'Test', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/' };
    out[s.latin] = {
      ...(!opts.noImage?.includes(s.latin) && { image: { fichier: `${slug(s.latin)}.jpg`, ...m } }),
      ...(!opts.noSound?.includes(s.latin) && { son: { fichier: `${slug(s.latin)}-chant.ogg`, ...m } }),
    };
  }
  return out;
}

/** Générateur pseudo-aléatoire reproductible. */
export function seeded(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
