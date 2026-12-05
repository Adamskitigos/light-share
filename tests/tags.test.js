/**
 * Sprint 3 — détection des tags d'importance : detectTags({ subject, body }).
 * Critères AC3.1 à AC3.11 et règles R1 à R5 : voir docs/exigences.md.
 * Dictionnaire : src/config/keywords.js.
 *
 * Contrat : detectTags renvoie { tags, isImportant }.
 * - tags : noms de tags sans doublon, triés par ordre alphabétique français
 *   (« Échéance » se range comme « Echeance », donc entre « Cours » et « Examen ») ;
 * - isImportant : true si tags n'est pas vide (R5).
 */
const { detectTags } = require('../src/utils/tags');

const C = 'Cours';
const E = 'Examen';
const D = 'Échéance';

// [libellé, sujet, corps, tags attendus]
const cases = [
  // --- Critères AC3.x -------------------------------------------------------
  // R1 : le mot-clé « convocation » est seulement dans le sujet.
  ['AC3.1 — mot-clé dans le sujet seulement', 'Convocation', 'Bonjour.', [E]],
  // R1 : le mot-clé « QCM » est seulement dans le corps.
  ['AC3.1 — mot-clé dans le corps seulement', 'Information', 'Le QCM aura lieu mardi.', [E]],
  // R2 : majuscules et accents ignorés.
  ['AC3.2 — « ÉPREUVE » en majuscules accentuées', 'ÉPREUVE de chimie', 'Bonjour.', [E]],
  // R2 : accents ignorés.
  ['AC3.2 — « epreuve » sans accent', 'epreuve de chimie', 'Bonjour.', [E]],
  // R2 : majuscule initiale accentuée.
  ['AC3.2 — « Épreuve » avec majuscule', 'Épreuve de chimie', 'Bonjour.', [E]],
  // R3 : « TP » dans « http » n'est pas un mot entier.
  ['AC3.3 — « TP » dans « http » ne compte pas', 'Lien', 'Voir http://exemple.test/page', []],
  // R4 : le pluriel simple « partiels » compte.
  ['AC3.4 — pluriel « partiels »', 'Planning', 'Les partiels commencent lundi.', [E]],
  // R5 : deux mots-clés du même tag (« examen », « partiel ») ne donnent le tag qu'une fois.
  ['AC3.5 — même tag déclenché deux fois, sans doublon', 'Examen final', 'Le partiel compte double.', [E]],
  // R3 : « CC » est un mot entier dans le sujet.
  ['AC3.6 — « CC » dans le sujet', 'CC de mathématiques jeudi', 'Bonjour, apportez une calculatrice.', [E]],
  // R3 : « cc » dans « accord » n'est pas un mot entier.
  ['AC3.7 — « accord » sans autre mot-clé', 'Accord pour la réunion', "Je suis d'accord avec la proposition.", []],
  // R2 + R4 : majuscules ignorées et pluriel simple.
  ['AC3.8 — « EXAMENS » au pluriel et en majuscules', 'EXAMENS DE JANVIER', 'Bonjour, voici le calendrier.', [E]],
  // R2 : accents ignorés.
  ['AC3.9 — « Epreuve » sans accent', 'Epreuve de physique', "Merci d'arriver quinze minutes en avance.", [E]],
  // R5 : « partiel » (Examen) et « date limite » (Échéance) donnent deux tags, triés.
  ['AC3.10 — deux tags dans le même email', 'Partiel et date limite', 'Le partiel a lieu le 12. Date limite pour le projet : le 20.', [D, E]],
  // R5 : aucun mot-clé, donc aucun tag et email non important.
  ['AC3.11 — aucun mot-clé', 'Pause café', 'Ça vous dit un café vendredi ?', []],

  // --- Au moins un mot-clé de chaque tag ------------------------------------
  // Dictionnaire, tag Examen : « soutenance ».
  ['Examen — « soutenance »', 'Information', 'Votre soutenance est fixée.', [E]],
  // Dictionnaire, tag Examen : expression « devoir surveillé ».
  ['Examen — expression « devoir surveillé »', 'Information', 'Le devoir surveillé commence à 9 h.', [E]],
  // Dictionnaire, tag Cours : « amphi ».
  ['Cours — « amphi »', 'Information', 'Rendez-vous en amphi B.', [C]],
  // Dictionnaire, tag Cours : expression « emploi du temps ».
  ['Cours — expression « emploi du temps »', 'Nouvel emploi du temps', 'Bonjour.', [C]],
  // Dictionnaire, tag Échéance : « deadline ».
  ['Échéance — « deadline »', 'Projet', 'La deadline approche.', [D]],
  // Dictionnaire, tag Échéance : expression « convention de stage ».
  ['Échéance — expression « convention de stage »', 'Stage', 'Signez votre convention de stage.', [D]],
  // R5 : un mot-clé de chaque tag donne les trois tags, triés par ordre alphabétique.
  ['Trois tags, triés', 'Annulation du partiel', 'Nouvelle date limite.', [C, D, E]],

  // --- Sigles en mot entier et à l'intérieur d'un autre mot -----------------
  // R3 : « CC » est un mot entier.
  ['Sigle CC — mot entier', 'Résultats du CC', 'Bonjour.', [E]],
  // R3 : « cc » dans « succès » n'est pas un mot entier.
  ['Sigle CC — dans « succès »', 'Bravo', 'Un grand succès pour tous.', []],
  // R2 + R3 : « cc » en minuscules, mot entier (copie carbone) : la règle ne fait pas la différence.
  ['Sigle CC — « en cc » en minuscules', 'Information', 'Je te mets en cc.', [E]],
  // R3 : « DS » est un mot entier.
  ['Sigle DS — mot entier', 'Information', 'Le DS a lieu lundi.', [E]],
  // R3 : « ds » dans « fonds » n'est pas un mot entier.
  ['Sigle DS — dans « fonds »', 'Association', 'Les fonds sont arrivés.', []],
  // R3 : « TD » est un mot entier.
  ['Sigle TD — mot entier', 'Information', 'Pause après le TD.', [C]],
  // R3 : « td » dans « postdoctorat » n'est pas un mot entier.
  ['Sigle TD — dans « postdoctorat »', 'Recherche', 'Un postdoctorat à Lyon.', []],
  // R3 : « TP » est un mot entier.
  ['Sigle TP — mot entier', 'Information', 'Le TP de réseau commence.', [C]],
  // R3 : « tp » dans « https » n'est pas un mot entier.
  ['Sigle TP — dans « https »', 'Lien', 'Voir https://exemple.test', []],

  // --- Mot-clé suivi ou précédé d'une ponctuation ----------------------------
  // R3 : la virgule termine le mot « partiel ».
  ['Ponctuation — « partiel, »', 'Information', 'Le partiel, puis les vacances.', [E]],
  // R3 : le point termine le sigle « CC ».
  ['Ponctuation — « CC. »', 'Information', 'Demain : CC.', [E]],
  // R3 : les parenthèses entourent le sigle « TD ».
  ['Ponctuation — « (TD) »', 'Information', 'Rendez-vous (TD) à 14 h.', [C]],
  // R3 : l'apostrophe droite sépare « l' » du mot « examen ».
  ["Ponctuation — « l'examen »", 'Information', "Résultats de l'examen.", [E]],
  // R3 : l'apostrophe typographique sépare aussi « l’ » du mot « examen ».
  ['Ponctuation — « l’examen »', 'Information', 'Résultats de l’examen.', [E]],

  // --- Sujet et corps vides ---------------------------------------------------
  // R1 : rien à analyser, donc aucun tag (R5 : non important).
  ['Sujet et corps vides', '', '', []],
  // R1 : seulement des espaces et des retours à la ligne.
  ['Sujet et corps ne contenant que des blancs', '   ', ' \n\t ', []],
];

describe('Sprint 3 — detectTags', () => {
  test.each(cases)('%s', (_label, subject, body, expectedTags) => {
    const result = detectTags({ subject, body });

    expect(result).toEqual({ tags: expectedTags, isImportant: expectedTags.length > 0 });
  });
});
