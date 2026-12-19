// Rapprochement entre un poilu de la base et son dossier d'images
// (public/images/necropoles/<commune>/<dossier>), indexé par le manifeste
// généré (documents-manifest.ts).
import { documentsManifest, type DocumentManifestEntry } from "./documents-manifest";
import type { Poilu } from "./poilus";

export type PoiluDocument = {
  /** URL publique de l'image */
  url: string;
  /** Nom du fichier sans extension, lisible */
  name: string;
  category: "documents" | "galerie";
  /** Catégorie lisible, déduite du nom de fichier (voir getDocumentGroup) */
  group: string;
};

/** Ordre d'affichage des catégories dans l'isotope. */
export const DOCUMENT_GROUPS = [
  "Fiches militaires",
  "Journaux de marche",
  "État civil",
  "Décorations",
  "Sépulture & mémoire",
  "Photos & divers",
] as const;

/**
 * Catégorie d'un document, déduite de son nom de fichier (FM, JMO, Décès 2,
 * Médaille militaire, Tombe, ...). Le premier groupe dont le motif correspond
 * gagne ; tout le reste va dans « Photos & divers ».
 */
export function getDocumentGroup(fileName: string): string {
  // Sans accents ni ponctuation pour rendre la détection tolérante.
  const n = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    // Underscores et tirets comme séparateurs (sinon \b ne coupe pas dedans).
    .replace(/[_\-.]+/g, " ");

  const rules: [string, RegExp][] = [
    // JMO avant État civil : « JMO 1, jour décès » parle aussi de décès.
    ["Journaux de marche", /\bjmo\b|journal des marches|historique/],
    ["Décorations", /medaille|legion|citation|croix de guerre|decoration|mplf/],
    [
      "Sépulture & mémoire",
      /tombe|sepulture|\bsdg\b|\bmam\b|monument aux morts|eglise|necropole|livre ?d?'?or|memorial|plaque|inhumation|ossuaire/,
    ],
    [
      "Fiches militaires",
      /\bfm\b|\bmdh\b|\bcicr\b|\banmt\b|fiche|matricule|revision|pupille|prisonnier/,
    ],
    ["État civil", /naissance|mariage|deces|tsa|pension|recensement|famille/],
  ];

  for (const [label, test] of rules) {
    if (test.test(n)) return label;
  }
  return "Photos & divers";
}

// Même algorithme que dans scripts/generate-documents-manifest.mjs :
// sans accents, minuscules, sans parenthèses, tokens triés.
export function normalizeNameKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    // Particules présentes dans les noms de dossiers mais pas forcément en base.
    // (après le remplacement des séparateurs : \b ne marche pas autour de "_")
    .replace(/\b(dit|dite)\b/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(" ");
}

/** Retrouve l'entrée du manifeste correspondant au poilu (nom + classe). */
export function getPoiluManifestEntry(poilu: Poilu): DocumentManifestEntry | undefined {
  const key = normalizeNameKey(poilu.nom);
  if (!key) return undefined;

  const matches = documentsManifest.filter((e) => e.nameKey === key);
  if (matches.length <= 1) return matches[0];

  // Plusieurs homonymes : on départage avec la classe de mobilisation.
  const byClasse = matches.find((e) => e.classe && e.classe === poilu.classe_service);
  return byClasse ?? matches[0];
}

/** Toutes les images du poilu, documents d'abord, dans l'ordre alphabétique. */
export function getPoiluDocuments(poilu: Poilu): PoiluDocument[] {
  const entry = getPoiluManifestEntry(poilu);
  if (!entry) return [];

  const build = (files: string[], category: PoiluDocument["category"]): PoiluDocument[] =>
    files.map((file) => ({
      url:
        "/" +
        ["images", "necropoles", entry.commune, entry.folder, category, file]
          .map(encodeURIComponent)
          .join("/"),
      name: file.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim(),
      category,
      group: getDocumentGroup(file),
    }));

  return [...build(entry.documents, "documents"), ...build(entry.galerie, "galerie")];
}
