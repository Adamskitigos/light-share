/**
 * Détection des tags d'importance (Sprint 3, règles R1 à R5 de docs/exigences.md).
 * Fonction pure : ni MongoDB ni Express.
 */
const KEYWORDS = require('../config/keywords');
const { normalize, phrasePattern } = require('../utils/text');

// R2 : normalize() retire les accents et passe en minuscules (texte et mots-clés).
// R3 : phrasePattern() exige un mot entier (ni lettre ni chiffre avant ou après).
// R4 : option plural, un « s » final facultatif (pluriel simple).
// Les espaces d'une expression acceptent n'importe quel blanc (espace, retour à la ligne).
function keywordPattern(keyword) {
  return phrasePattern(keyword, { plural: true });
}

// Expressions compilées une seule fois, au chargement du module.
const RULES = Object.entries(KEYWORDS).map(([tag, keywords]) => ({
  tag,
  patterns: keywords.map(keywordPattern),
}));

const frenchOrder = new Intl.Collator('fr').compare;

/**
 * @param {{ subject?: string, body?: string }} email
 * @returns {{ tags: string[], isImportant: boolean }}
 *   tags : sans doublon, ordre alphabétique français ; isImportant : au moins un tag (R5).
 */
function detectTags({ subject = '', body = '' } = {}) {
  // R1 : sujet et corps, séparés pour qu'un mot ne se forme pas à leur jonction.
  const text = normalize(`${subject}\n${body}`);

  const tags = RULES
    .filter(({ patterns }) => patterns.some((pattern) => pattern.test(text)))
    .map(({ tag }) => tag)
    .sort(frenchOrder);

  return { tags, isImportant: tags.length > 0 };
}

module.exports = { detectTags };
