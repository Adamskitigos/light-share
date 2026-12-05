/**
 * Importance d'un email pour un utilisateur donné (Sprint 3).
 * Le choix d'un destinataire (importanceOverrides) l'emporte sur les tags (isImportant).
 * Fonctions pures, sans MongoDB ni Express.
 */

const IMPORTANCE_CHOICES = Object.freeze(['important', 'normal', 'auto']);

function overrideFor(email, userId) {
  return (email.importanceOverrides || []).find((o) => String(o.user) === String(userId)) || null;
}

// { important, source } : source = 'user' si l'utilisateur a choisi, 'tags' sinon.
function importanceFor(email, userId) {
  const override = overrideFor(email, userId);
  if (override) {
    return { important: override.important, source: 'user' };
  }
  return { important: Boolean(email.isImportant), source: 'tags' };
}

module.exports = { IMPORTANCE_CHOICES, importanceFor };
