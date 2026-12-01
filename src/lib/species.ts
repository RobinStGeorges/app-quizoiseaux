// Oiseaux du quiz : espèces courantes de France, rangées par milieu.
// Le groupe sert à choisir des mauvaises réponses plausibles (oiseaux du même milieu).
// Ajouter une espèce : une ligne ici, puis `npm run medias` pour récupérer sa photo et son chant.

export type Groupe = 'jardin' | 'campagne' | 'foret' | 'rapace' | 'nocturne';

export interface Species {
  latin: string;
  nom: string;
  groupe: Groupe;
}

export const GROUPES: Record<Groupe, string> = {
  jardin: 'Jardin',
  campagne: 'Campagne',
  foret: 'Forêt',
  rapace: 'Rapaces',
  nocturne: 'Rapaces nocturnes',
};

export const SPECIES: readonly Species[] = [
  // Jardin
  { latin: 'Parus major', nom: 'Mésange charbonnière', groupe: 'jardin' },
  { latin: 'Cyanistes caeruleus', nom: 'Mésange bleue', groupe: 'jardin' },
  { latin: 'Erithacus rubecula', nom: 'Rougegorge familier', groupe: 'jardin' },
  { latin: 'Turdus merula', nom: 'Merle noir', groupe: 'jardin' },
  { latin: 'Fringilla coelebs', nom: 'Pinson des arbres', groupe: 'jardin' },
  { latin: 'Passer domesticus', nom: 'Moineau domestique', groupe: 'jardin' },
  { latin: 'Troglodytes troglodytes', nom: 'Troglodyte mignon', groupe: 'jardin' },
  { latin: 'Phoenicurus ochruros', nom: 'Rougequeue noir', groupe: 'jardin' },
  { latin: 'Carduelis carduelis', nom: 'Chardonneret élégant', groupe: 'jardin' },
  { latin: 'Chloris chloris', nom: "Verdier d'Europe", groupe: 'jardin' },
  { latin: 'Columba palumbus', nom: 'Pigeon ramier', groupe: 'jardin' },
  { latin: 'Streptopelia decaocto', nom: 'Tourterelle turque', groupe: 'jardin' },
  { latin: 'Sturnus vulgaris', nom: 'Étourneau sansonnet', groupe: 'jardin' },
  { latin: 'Hirundo rustica', nom: 'Hirondelle rustique', groupe: 'jardin' },
  { latin: 'Turdus philomelos', nom: 'Grive musicienne', groupe: 'jardin' },
  { latin: 'Pica pica', nom: 'Pie bavarde', groupe: 'jardin' },
  { latin: 'Prunella modularis', nom: 'Accenteur mouchet', groupe: 'jardin' },
  { latin: 'Sylvia atricapilla', nom: 'Fauvette à tête noire', groupe: 'jardin' },
  // Campagne
  { latin: 'Alauda arvensis', nom: 'Alouette des champs', groupe: 'campagne' },
  { latin: 'Emberiza citrinella', nom: 'Bruant jaune', groupe: 'campagne' },
  { latin: 'Corvus corone', nom: 'Corneille noire', groupe: 'campagne' },
  { latin: 'Upupa epops', nom: 'Huppe fasciée', groupe: 'campagne' },
  { latin: 'Cuculus canorus', nom: 'Coucou gris', groupe: 'campagne' },
  { latin: 'Phasianus colchicus', nom: 'Faisan de Colchide', groupe: 'campagne' },
  { latin: 'Perdix perdix', nom: 'Perdrix grise', groupe: 'campagne' },
  { latin: 'Saxicola rubicola', nom: 'Tarier pâtre', groupe: 'campagne' },
  { latin: 'Luscinia megarhynchos', nom: 'Rossignol philomèle', groupe: 'campagne' },
  { latin: 'Apus apus', nom: 'Martinet noir', groupe: 'campagne' },
  { latin: 'Linaria cannabina', nom: 'Linotte mélodieuse', groupe: 'campagne' },
  // Forêt
  { latin: 'Picus viridis', nom: 'Pic vert', groupe: 'foret' },
  { latin: 'Dendrocopos major', nom: 'Pic épeiche', groupe: 'foret' },
  { latin: 'Garrulus glandarius', nom: 'Geai des chênes', groupe: 'foret' },
  { latin: 'Sitta europaea', nom: 'Sittelle torchepot', groupe: 'foret' },
  { latin: 'Certhia brachydactyla', nom: 'Grimpereau des jardins', groupe: 'foret' },
  { latin: 'Oriolus oriolus', nom: "Loriot d'Europe", groupe: 'foret' },
  { latin: 'Regulus regulus', nom: 'Roitelet huppé', groupe: 'foret' },
  { latin: 'Phylloscopus collybita', nom: 'Pouillot véloce', groupe: 'foret' },
  { latin: 'Aegithalos caudatus', nom: 'Mésange à longue queue', groupe: 'foret' },
  { latin: 'Pyrrhula pyrrhula', nom: 'Bouvreuil pivoine', groupe: 'foret' },
  // Rapaces
  { latin: 'Buteo buteo', nom: 'Buse variable', groupe: 'rapace' },
  { latin: 'Falco tinnunculus', nom: 'Faucon crécerelle', groupe: 'rapace' },
  { latin: 'Falco peregrinus', nom: 'Faucon pèlerin', groupe: 'rapace' },
  { latin: 'Milvus milvus', nom: 'Milan royal', groupe: 'rapace' },
  { latin: 'Milvus migrans', nom: 'Milan noir', groupe: 'rapace' },
  { latin: 'Accipiter nisus', nom: "Épervier d'Europe", groupe: 'rapace' },
  { latin: 'Circus aeruginosus', nom: 'Busard des roseaux', groupe: 'rapace' },
  // Rapaces nocturnes
  { latin: 'Strix aluco', nom: 'Chouette hulotte', groupe: 'nocturne' },
  { latin: 'Tyto alba', nom: 'Effraie des clochers', groupe: 'nocturne' },
  { latin: 'Athene noctua', nom: "Chevêche d'Athéna", groupe: 'nocturne' },
  { latin: 'Asio otus', nom: 'Hibou moyen-duc', groupe: 'nocturne' },
  { latin: 'Bubo bubo', nom: "Grand-duc d'Europe", groupe: 'nocturne' },
  { latin: 'Otus scops', nom: 'Petit-duc scops', groupe: 'nocturne' },
];

export const BY_LATIN: ReadonlyMap<string, Species> = new Map(SPECIES.map((s) => [s.latin, s]));

/** Nom de fichier sans accents ni espaces : « Parus major » → « parus-major ». */
export function slug(latin: string): string {
  return latin
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
