/**
 * Outils de recherche dans le texte, partagés par la détection des tags (Sprint 3)
 * et la recherche par module (Sprint 4).
 */

// Retire les accents (é -> e) et passe en minuscules : la casse et les accents sont ignorés.
function normalize(text) {
  return String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Échappe les caractères spéciaux pour utiliser un texte tel quel dans une expression régulière.
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Expression qui trouve `phrase` comme mot ou expression entière dans un texte normalisé :
 * ni précédée ni suivie d'une lettre ou d'un chiffre ; les espaces acceptent tout blanc.
 * Option `plural` : un « s » final facultatif.
 */
function phrasePattern(phrase, { plural = false } = {}) {
  const body = escapeRegExp(normalize(phrase)).replace(/ +/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}${plural ? 's?' : ''}(?![\\p{L}\\p{N}])`, 'iu');
}

module.exports = { normalize, escapeRegExp, phrasePattern };
