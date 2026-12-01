// Télécharge, pour chaque espèce du quiz, une photo et un chant sous licence libre depuis
// Wikimedia Commons, dans public/medias/, et écrit les crédits dans src/data/medias.json.
//
//   npm run medias                      → complète les espèces qui n'ont pas encore leurs médias
//   npm run medias -- --force           → refait tout
//   npm run medias -- "Parus major"     → refait seulement cette espèce (plusieurs possibles)
//
// Un média mal choisi ? Indique le fichier voulu dans scripts/medias-choix.json, par exemple :
//   { "Parus major": { "son": "File:Parus major - song.ogg", "image": "File:Great tit.jpg" } }
// puis relance avec le nom de l'espèce.
//
// À lancer sur ton PC (Node 22), une seule fois puis à chaque ajout d'espèce, et commiter le résultat.
// Ça ne tourne pas pendant le build : le déploiement n'a pas besoin du réseau vers Wikimedia.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { audioExt, credit, imageExt, isFree, pickAudio } from './medias-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'medias');
const INDEX = join(ROOT, 'src', 'data', 'medias.json');
const CHOIX = join(ROOT, 'scripts', 'medias-choix.json');
const UA = 'QuizOiseaux/1.0 (https://lepetitperchoir.fr ; quiz familial) node-fetch';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';

// La liste des espèces vit dans src/lib/species.ts : on la lit sans compilateur.
function readSpecies() {
  const src = readFileSync(join(ROOT, 'src', 'lib', 'species.ts'), 'utf8');
  const out = [];
  for (const m of src.matchAll(/\{ latin: '([^']+)', nom: (['"])(.+?)\2/g)) out.push({ latin: m[1], nom: m[3] });
  return out;
}

const slug = (latin) =>
  latin.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, as = 'json') {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
    if (res.ok) return as === 'json' ? res.json() : Buffer.from(await res.arrayBuffer());
    if (res.status === 429 || res.status >= 500) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    throw new Error(`HTTP ${res.status} pour ${url}`);
  }
  throw new Error(`Trop d'échecs pour ${url}`);
}

function api(base, params) {
  const u = new URL(base);
  for (const [k, v] of Object.entries({ format: 'json', formatversion: '2', origin: '*', ...params })) {
    u.searchParams.set(k, String(v));
  }
  return get(u.toString());
}

/** Infos Commons de plusieurs fichiers (titres « File:… »), dans l'ordre demandé. */
async function fileInfos(titles, extra = {}) {
  if (titles.length === 0) return [];
  const data = await api(COMMONS, {
    action: 'query',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiextmetadatafilter: 'Artist|Credit|LicenseShortName|NonFree',
    titles: titles.join('|'),
    ...extra,
  });
  const pages = data?.query?.pages ?? [];
  const norm = new Map((data?.query?.normalized ?? []).map((n) => [n.from, n.to]));
  return titles
    .map((t) => pages.find((p) => p.title === (norm.get(t) ?? t)))
    .filter((p) => p && p.imageinfo?.[0])
    .map((p) => ({ title: p.title, ...p.imageinfo[0] }));
}

async function findImage(latin, forced) {
  let title = forced;
  if (!title) {
    for (const wiki of ['fr', 'en']) {
      const data = await api(`https://${wiki}.wikipedia.org/w/api.php`, {
        action: 'query',
        prop: 'pageimages',
        piprop: 'name',
        titles: latin,
        redirects: 1,
      });
      const name = data?.query?.pages?.[0]?.pageimage;
      if (name) {
        title = `File:${name}`;
        break;
      }
    }
  }
  if (!title) return null;
  const [info] = await fileInfos([title], { iiurlwidth: 800 });
  return info && isFree(info) && (info.thumburl || info.url) ? info : null;
}

async function findSound(latin, forced) {
  if (forced) {
    const [info] = await fileInfos([forced]);
    return info && audioExt(info.mime) && isFree(info) ? info : null;
  }
  const data = await api(COMMONS, {
    action: 'query',
    list: 'search',
    srsearch: `"${latin}" filetype:audio`,
    srnamespace: 6,
    srlimit: 40,
  });
  const titles = (data?.query?.search ?? []).map((s) => s.title);
  const infos = [];
  for (let i = 0; i < titles.length; i += 20) infos.push(...(await fileInfos(titles.slice(i, i + 20))));
  return pickAudio(infos, latin);
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const only = args.filter((a) => !a.startsWith('--'));
  const species = readSpecies();
  if (species.length === 0) throw new Error('Aucune espèce lue dans src/lib/species.ts');
  const index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : {};
  const choix = existsSync(CHOIX) ? JSON.parse(readFileSync(CHOIX, 'utf8')) : {};
  mkdirSync(OUT_DIR, { recursive: true });

  const missing = [];
  for (const { latin, nom } of species) {
    if (only.length && !only.includes(latin)) continue;
    const entry = { ...(index[latin] ?? {}) };
    const redo = force || only.includes(latin);
    process.stdout.write(`${nom} (${latin}) … `);
    try {
      if (redo || !entry.image || !existsSync(join(OUT_DIR, entry.image.fichier))) {
        delete entry.image;
        const info = await findImage(latin, choix[latin]?.image);
        const url = info?.thumburl || info?.url;
        const ext = url && imageExt(url);
        if (info && ext) {
          const fichier = `${slug(latin)}.${ext}`;
          writeFileSync(join(OUT_DIR, fichier), await get(url, 'buffer'));
          entry.image = credit(info, fichier);
        }
        await sleep(300);
      }
      if (redo || !entry.son || !existsSync(join(OUT_DIR, entry.son.fichier))) {
        delete entry.son;
        const info = await findSound(latin, choix[latin]?.son);
        const ext = info && audioExt(info.mime);
        if (info && ext) {
          const fichier = `${slug(latin)}-chant.${ext}`;
          writeFileSync(join(OUT_DIR, fichier), await get(info.url, 'buffer'));
          entry.son = credit(info, fichier);
        }
        await sleep(300);
      }
    } catch (e) {
      console.log(`erreur : ${e instanceof Error ? e.message : e}`);
    }
    if (entry.image || entry.son) index[latin] = entry;
    else delete index[latin];
    const got = [entry.image && 'photo', entry.son && 'chant'].filter(Boolean).join(' + ') || 'rien';
    console.log(got);
    if (!entry.image || !entry.son) missing.push(`${nom} : ${!entry.image ? 'photo ' : ''}${!entry.son ? 'chant' : ''}`);
    // Sauvegarde au fil de l'eau : on peut interrompre et relancer.
    const sorted = Object.fromEntries(Object.keys(index).sort().map((k) => [k, index[k]]));
    writeFileSync(INDEX, JSON.stringify(sorted, null, 2) + '\n');
  }

  console.log(`\nTerminé. Médias dans public/medias/, crédits dans src/data/medias.json.`);
  if (missing.length) {
    console.log(`\nIl manque encore (ces espèces seront seulement utilisées comme mauvaises réponses) :`);
    for (const m of missing) console.log(`  - ${m}`);
    console.log(`Tu peux choisir un fichier à la main dans scripts/medias-choix.json.`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
