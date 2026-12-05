/**
 * Sprint 4 — emails d'un module pour un utilisateur (AC4.x, décision D4.1).
 *
 * Un email apparaît pour le module X si :
 * - l'utilisateur en est destinataire (D4.4) ;
 * - son expéditeur enseigne X ;
 * - et le sujet ou le corps cite le code ou le nom de X, sauf si l'expéditeur
 *   n'enseigne que X : tous ses emails apparaissent alors.
 * La règle est appliquée au moment de la recherche (D4.5).
 */
const mongoose = require('mongoose');
const Module = require('../models/Module');
const Email = require('../models/Email');
const { normalize, phrasePattern } = require('../utils/text');

// Le code ou le nom est-il cité dans le sujet ou dans le corps ?
// Casse et accents ignorés, mot entier (R2, R3) ; le texte est échappé avant d'entrer dans l'expression.
// Sujet et corps sont testés séparément : une citation ne peut pas chevaucher les deux.
function citesModule(email, patterns) {
  const fields = [email.subject || '', email.body || ''].map(normalize);
  return patterns.some((pattern) => fields.some((field) => pattern.test(field)));
}

/**
 * @param {string} moduleCode code du module (casse indifférente)
 * @param {string|mongoose.Types.ObjectId} userId utilisateur dont on cherche les emails reçus
 * @returns {Promise<null | { module: { code, name }, teachers: { id, name, email }[], emails: object[] }>}
 */
async function findEmailsByModule(moduleCode, userId) {
  const code = typeof moduleCode === 'string' ? moduleCode.trim() : '';
  if (!code) {
    return null;
  }

  // Le schéma stocke le code en majuscules et applique la même conversion à la recherche.
  const module = await Module.findOne({ code }).populate('teachers', 'name email').lean();
  if (!module) {
    return null; // AC4.3
  }

  const teachers = module.teachers
    .filter(Boolean) // compte enseignant supprimé
    .map((t) => ({ id: String(t._id), name: t.name, email: t.email }));
  const result = { module: { code: module.code, name: module.name }, teachers, emails: [] };
  if (teachers.length === 0) {
    return result; // AC4.4
  }

  const teacherIds = teachers.map((t) => new mongoose.Types.ObjectId(t.id));

  // Nombre de modules enseignés par chacun des enseignants de X.
  const taught = await Module.find({ teachers: { $in: teacherIds } }, 'teachers').lean();
  const moduleCount = new Map();
  for (const m of taught) {
    for (const t of m.teachers.map(String)) {
      moduleCount.set(t, (moduleCount.get(t) || 0) + 1);
    }
  }

  const patterns = [phrasePattern(module.code), phrasePattern(module.name)];

  // AC4.10 : uniquement les emails reçus par l'utilisateur, envoyés par un enseignant de X.
  const candidates = await Email.find({ to: userId, from: { $in: teacherIds } })
    .sort({ sentAt: -1 })
    .populate('from', 'name email')
    .lean();

  result.emails = candidates.filter((email) => {
    const senderModules = moduleCount.get(String(email.from._id)) || 0;
    return senderModules === 1 || citesModule(email, patterns); // AC4.5 / AC4.6 à AC4.8
  });
  return result;
}

module.exports = { findEmailsByModule };
