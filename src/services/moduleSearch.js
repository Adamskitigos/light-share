/**
 * Sprint 4 — emails d'un module pour un utilisateur (AC4.x, décision D4.1).
 * Pas encore implémenté : les tests de tests/moduleSearch.test.js doivent échouer.
 *
 * Contrat : findEmailsByModule(moduleCode, userId) renvoie une promesse de
 *   - null si aucun module n'a ce code ;
 *   - sinon { module: { code, name }, teachers: [{ id, name, email }], emails: [...] },
 *     emails = emails reçus par userId, du plus récent au plus ancien, expéditeur peuplé.
 */
async function findEmailsByModule() {
  throw new Error('findEmailsByModule : pas encore implémenté');
}

module.exports = { findEmailsByModule };
