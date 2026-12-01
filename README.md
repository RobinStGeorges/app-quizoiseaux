# app-quizoiseaux — Le Petit Perchoir

Quiz pour reconnaître les oiseaux de France à leur photo ou à leur chant, servi sous
**https://lepetitperchoir.fr/quizoiseaux/**. Application indépendante (dépôt, données et déploiement
séparés), intégrée au portail via `famille-core` (v0.2.0).

## Le jeu
- Accueil : 3 boutons **Jouer · Chants**, **Jouer · Images**, **Jouer · Mix** (une photo, puis un chant, en alternance).
- Une partie = 10 questions, 4 propositions dont une seule bonne. Un oiseau n'est à deviner qu'une fois par partie.
- Les 3 mauvaises réponses viennent surtout du même milieu (jardin, campagne, forêt, rapaces, rapaces nocturnes).
- Après chaque réponse : correction, nom de l'oiseau, sa photo (question chant) ou son chant (question photo).
- Fin de partie : score, temps de réflexion (pauses de correction non comptées), récapitulatif, record.
- 54 espèces dans `src/lib/species.ts`. Une espèce sans photo ou sans chant reste proposée comme mauvaise réponse.

## Photos et chants
Ils sont **embarqués dans l'app** (`public/medias/`), crédits dans `src/data/medias.json`, page « Crédits » dans l'app.
Ils viennent de Wikimedia Commons (licences libres seulement ; beaucoup d'enregistrements Xeno-canto y sont déposés).

```bash
npm run medias                     # télécharge ce qui manque (≈ 5 min, à relancer sans risque)
npm run medias -- --force          # refait tout
npm run medias -- "Parus major"    # refait une espèce
```
Un média ne convient pas ? Indique le fichier Commons voulu dans `scripts/medias-choix.json` :
`{ "Parus major": { "son": "File:….ogg", "image": "File:….jpg" } }`, puis relance pour cette espèce.
Le script tourne **sur ton PC**, pas pendant le build : commite `public/medias/` et `src/data/medias.json`.

Sur le téléphone, un média vu une fois est gardé en cache (hors connexion ensuite).

## Classement
- Données : `families/{familyId}/apps/quizoiseaux/records/{uid}` →
  `{ displayName, best: { "son" | "image" | "mix": { good, ms, at } }, updatedAt }`.
- Un classement par mode : le plus de bonnes réponses, puis le plus rapide. Top 5 sur l'accueil.
- Comme Mastermind : record recopié dans toutes les familles de la personne, membres partis masqués.
- Aucune règle Firestore à modifier (règle générique `apps/{id}`).

## Développement
```bash
npm install
npm run dev        # http://localhost:5182/quizoiseaux/ (projet Firebase famille-dev)
npm test           # Vitest
npm run check      # svelte-check
npm run build      # dist/
```

## Déploiement
Cloudflare Workers Builds depuis ce dépôt : build `npm run build`, deploy `npx wrangler deploy`.
Worker : **`famille-quizoiseaux`** (le routeur envoie `/quizoiseaux/…` vers ce Worker).
