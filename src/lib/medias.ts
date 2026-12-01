// Photos et chants embarqués dans l'app (public/medias/), décrits par src/data/medias.json.
// Ce fichier est produit par `npm run medias` (scripts/medias.mjs) : ne pas l'écrire à la main.

export interface Media {
  fichier: string; // nom du fichier dans public/medias/
  auteur: string;
  licence: string;
  source: string; // page de la fiche sur Wikimedia Commons
}

export interface SpeciesMedia {
  image?: Media;
  son?: Media;
}

export type MediaIndex = Record<string, SpeciesMedia>;

const FILE = /^[a-z0-9-]+\.(jpe?g|png|webp|ogg|oga|opus|mp3|m4a|wav)$/;

function parseMedia(raw: unknown): Media | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const str = (k: string) => (typeof o[k] === 'string' ? (o[k] as string).trim() : '');
  const fichier = str('fichier');
  if (!FILE.test(fichier)) return undefined;
  return { fichier, auteur: str('auteur') || 'Auteur inconnu', licence: str('licence'), source: str('source') };
}

/** Lecture tolérante de medias.json : une entrée abîmée est simplement ignorée. */
export function parseMediaIndex(raw: unknown): MediaIndex {
  const out: MediaIndex = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [latin, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const v = value as Record<string, unknown>;
    const image = parseMedia(v.image);
    const son = parseMedia(v.son);
    if (image || son) out[latin] = { ...(image && { image }), ...(son && { son }) };
  }
  return out;
}

/** Adresse publique d'un fichier, sous la base de l'app (/quizoiseaux/medias/…). */
export function mediaUrl(m: Media, base: string = import.meta.env.BASE_URL): string {
  return `${base.replace(/\/?$/, '/')}medias/${m.fichier}`;
}
