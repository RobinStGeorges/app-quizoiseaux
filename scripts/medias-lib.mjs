// Choix des photos et des chants sur Wikimedia Commons : fonctions pures (testées dans test/).
// Utilisées par scripts/medias.mjs, qui fait les appels réseau et écrit les fichiers.

/** @typedef {{ title: string, mime: string, size: number, url: string, thumburl?: string, descriptionurl: string, extmetadata?: Record<string, { value?: unknown }> }} FileInfo */
/** @typedef {{ fichier: string, auteur: string, licence: string, source: string }} Credit */

const AUDIO_EXT = /** @type {Record<string, string>} */ ({
  'audio/ogg': 'ogg',
  'application/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/x-wav': 'wav',
  'audio/wav': 'wav',
  'audio/webm': 'webm',
});

export const MIN_AUDIO_BYTES = 40_000;
export const MAX_AUDIO_BYTES = 2_500_000;

/** Texte brut d'un champ HTML de Commons (Artist, LicenseShortName…). @param {unknown} html @returns {string} */
export function plain(html) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

/** @param {FileInfo} f @param {string} key */
function meta(f, key) {
  return plain(f.extmetadata?.[key]?.value);
}

/** Vrai si la licence permet de réutiliser le fichier (licences libres et domaine public). @param {FileInfo} f */
export function isFree(f) {
  if (meta(f, 'NonFree')) return false;
  const lic = meta(f, 'LicenseShortName');
  return /^(cc[ -]|cc0|public domain|pd|gfdl|attribution|free art)/i.test(lic) || /domaine public/i.test(lic);
}

/** @param {FileInfo} f @param {string} fichier @returns {Credit} */
export function credit(f, fichier) {
  return {
    fichier,
    auteur: meta(f, 'Artist') || meta(f, 'Credit') || 'Auteur inconnu',
    licence: meta(f, 'LicenseShortName'),
    source: f.descriptionurl,
  };
}

/** @param {string} mime @returns {string | null} */
export function audioExt(mime) {
  return AUDIO_EXT[String(mime).toLowerCase()] ?? null;
}

/** @param {string} url @returns {string | null} */
export function imageExt(url) {
  const m = /\.(jpe?g|png|webp)(?:$|\?)/i.exec(String(url));
  return m ? m[1].toLowerCase().replace('jpeg', 'jpg') : null;
}

/**
 * Note d'un enregistrement : null s'il ne convient pas.
 * Il doit porter le nom latin exact dans son titre (évite les espèces voisines), être libre,
 * dans un format lisible par Android et d'une taille raisonnable. Les « song » / « chant » sont préférés.
 * @param {FileInfo} f @param {string} latin @param {number} position rang dans la recherche
 */
export function scoreAudio(f, latin, position) {
  const title = f.title.toLowerCase();
  if (!title.includes(latin.toLowerCase())) return null;
  const ext = audioExt(f.mime);
  if (!ext || !isFree(f)) return null;
  if (!(f.size >= MIN_AUDIO_BYTES && f.size <= MAX_AUDIO_BYTES)) return null;
  if (ext === 'wav' && f.size > 1_200_000) return null;
  let score = 100 - position;
  if (/\b(song|chant|singing|gesang)\b/.test(title)) score += 60;
  if (/\b(call|cri)\b/.test(title)) score += 15;
  if (/\b(alarm|juvenile|begging|flight call|wing|drum)/.test(title)) score -= 25;
  if (ext === 'ogg' || ext === 'mp3') score += 20;
  if (f.size >= 120_000 && f.size <= 1_200_000) score += 20;
  return score;
}

/** Le meilleur enregistrement d'une liste de résultats de recherche (dans l'ordre de la recherche). @param {FileInfo[]} files @param {string} latin @returns {FileInfo | null} */
export function pickAudio(files, latin) {
  /** @type {FileInfo | null} */
  let best = null;
  let bestScore = -Infinity;
  files.forEach((f, i) => {
    const s = scoreAudio(f, latin, i);
    if (s !== null && s > bestScore) {
      best = f;
      bestScore = s;
    }
  });
  return best;
}
