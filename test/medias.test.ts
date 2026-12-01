import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { mediaUrl, parseMediaIndex } from '../src/lib/medias';
import { SPECIES, slug } from '../src/lib/species';
import { audioExt, credit, imageExt, isFree, pickAudio, plain } from '../scripts/medias-lib.mjs';

const file = (title: string, size: number, opts: { mime?: string; lic?: string; artist?: string } = {}) => ({
  title,
  size,
  mime: opts.mime ?? 'audio/ogg',
  url: `https://upload.wikimedia.org/x/${encodeURIComponent(title)}`,
  descriptionurl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
  extmetadata: {
    LicenseShortName: { value: opts.lic ?? 'CC BY-SA 4.0' },
    Artist: { value: opts.artist ?? '<a href="//commons.wikimedia.org/wiki/User:X">Jean&nbsp;Dupont</a>' },
  },
});

describe('index des médias (app)', () => {
  it('lecture tolérante', () => {
    const idx = parseMediaIndex({
      'Parus major': {
        image: { fichier: 'parus-major.jpg', auteur: 'A', licence: 'CC0', source: 's' },
        son: { fichier: '../../evil.ogg' },
      },
      'Pica pica': 'abîmé',
      'Bubo bubo': { son: { fichier: 'bubo-bubo-chant.ogg' } },
    });
    expect(Object.keys(idx)).toEqual(['Parus major', 'Bubo bubo']);
    expect(idx['Parus major'].son).toBeUndefined();
    expect(idx['Bubo bubo'].son?.auteur).toBe('Auteur inconnu');
    expect(parseMediaIndex(null)).toEqual({});
  });

  it('adresse sous la base de l’app', () => {
    const m = { fichier: 'a.jpg', auteur: '', licence: '', source: '' };
    expect(mediaUrl(m, '/quizoiseaux/')).toBe('/quizoiseaux/medias/a.jpg');
    expect(mediaUrl(m, '/quizoiseaux')).toBe('/quizoiseaux/medias/a.jpg');
  });

  it('le fichier medias.json livré est lisible', () => {
    const raw = JSON.parse(readFileSync('src/data/medias.json', 'utf8'));
    expect(() => parseMediaIndex(raw)).not.toThrow();
  });
});

describe('espèces', () => {
  it('noms latins et fichiers uniques, au moins 4 oiseaux par milieu', () => {
    expect(new Set(SPECIES.map((s) => s.latin)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => slug(s.latin))).size).toBe(SPECIES.length);
    const groups = new Map<string, number>();
    SPECIES.forEach((s) => groups.set(s.groupe, (groups.get(s.groupe) ?? 0) + 1));
    groups.forEach((n) => expect(n).toBeGreaterThanOrEqual(4));
    expect(slug("Athene noctua")).toBe('athene-noctua');
  });

  it('le script relit bien toute la liste des espèces', () => {
    const src = readFileSync('src/lib/species.ts', 'utf8');
    const found = [...src.matchAll(/\{ latin: '([^']+)', nom: (['"])(.+?)\2/g)].map((m) => [m[1], m[3]]);
    expect(found).toEqual(SPECIES.map((s) => [s.latin, s.nom]));
  });
});

describe('choix des médias sur Commons (script)', () => {
  it('nettoie les crédits HTML', () => {
    expect(plain('<a href="x">Jean&nbsp;Dupont</a> &amp; <b>co</b>')).toBe('Jean Dupont & co');
    const c = credit(file('File:Parus major song.ogg', 300000), 'parus-major-chant.ogg');
    expect(c).toEqual({
      fichier: 'parus-major-chant.ogg',
      auteur: 'Jean Dupont',
      licence: 'CC BY-SA 4.0',
      source: 'https://commons.wikimedia.org/wiki/File%3AParus%20major%20song.ogg',
    });
  });

  it('licences libres seulement', () => {
    expect(isFree(file('a', 1, { lic: 'CC BY 4.0' }))).toBe(true);
    expect(isFree(file('a', 1, { lic: 'CC0' }))).toBe(true);
    expect(isFree(file('a', 1, { lic: 'Public domain' }))).toBe(true);
    expect(isFree(file('a', 1, { lic: 'Fair use' }))).toBe(false);
    expect(isFree(file('a', 1, { lic: '' }))).toBe(false);
  });

  it('formats', () => {
    expect(audioExt('audio/ogg')).toBe('ogg');
    expect(audioExt('audio/mpeg')).toBe('mp3');
    expect(audioExt('audio/flac')).toBeNull();
    expect(imageExt('https://upload.wikimedia.org/a/800px-Great_tit.jpg')).toBe('jpg');
    expect(imageExt('https://x/800px-B.JPEG')).toBe('jpg');
    expect(imageExt('https://x/a.tif')).toBeNull();
  });

  it('préfère un chant de la bonne espèce, de taille raisonnable', () => {
    const files = [
      file('File:Parus major alarm call.ogg', 200000),
      file('File:Cyanistes caeruleus song.ogg', 300000), // autre espèce
      file('File:XC1 - Mésange - Parus major song.flac', 300000, { mime: 'audio/flac' }), // format refusé
      file('File:Parus major song (enorme).wav', 9000000, { mime: 'audio/x-wav' }), // trop gros
      file('File:XC2 - Great Tit - Parus major.mp3', 400000, { mime: 'audio/mpeg' }),
      file('File:Parus major song.ogg', 500000),
      file('File:Parus major song non libre.ogg', 500000, { lic: 'Fair use' }),
    ];
    expect(pickAudio(files, 'Parus major')?.title).toBe('File:Parus major song.ogg');
    expect(pickAudio(files.slice(0, 5), 'Parus major')?.title).toBe('File:XC2 - Great Tit - Parus major.mp3');
    expect(pickAudio([files[1]], 'Parus major')).toBeNull();
  });
});
