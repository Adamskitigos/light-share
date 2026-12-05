const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const User = require('../models/User');
const Module = require('../models/Module');
const { findEmailsByModule } = require('../services/moduleSearch');
const { formatDate } = require('../utils/format');
const { importanceFor } = require('../services/importance');

const router = express.Router();

// Utilisateur connecté, ou fermeture de la session si son compte a été supprimé.
async function currentUser(req, res, next) {
  const user = await User.findById(req.session.userId);
  if (!user) {
    req.session.destroy((err) => (err ? next(err) : res.redirect('/login')));
    return null;
  }
  return user;
}

// Page d'un module : enseignants et emails (D4.1). Partagée par /search?module= et /modules/:code.
async function renderModulePage(req, res, next, code) {
  const user = await currentUser(req, res, next);
  if (!user) return undefined;

  const modules = await Module.find({}, 'code name').sort({ code: 1 }).lean();
  const view = { user, modules, selected: code.toUpperCase(), searched: Boolean(code), notFound: false, result: null };
  if (!code) {
    return res.render('search', view); // formulaire seul
  }

  const result = await findEmailsByModule(code, user._id);
  if (!result) {
    return res.status(404).render('search', { ...view, notFound: true }); // AC4.3
  }

  const emails = result.emails.map((email) => ({
    id: String(email._id),
    fromName: email.from ? email.from.name : 'Expéditeur inconnu',
    fromEmail: email.from ? email.from.email : '',
    subject: email.subject,
    sentAtIso: email.sentAt.toISOString(),
    sentAtLabel: formatDate(email.sentAt),
    important: importanceFor(email, user._id).important,
  }));

  return res.render('search', { ...view, result: { ...result, emails } });
}

// GET /search?module=CODE : recherche par liste déroulante.
router.get('/search', requireAuth, (req, res, next) => {
  const code = typeof req.query.module === 'string' ? req.query.module.trim() : '';
  return renderModulePage(req, res, next, code);
});

// GET /modules : liste des modules, avec code, intitulé et enseignants (AC4.1).
router.get('/modules', requireAuth, async (req, res, next) => {
  const user = await currentUser(req, res, next);
  if (!user) return undefined;

  const modules = await Module.find({}, 'code name teachers')
    .sort({ code: 1 })
    .populate('teachers', 'name email')
    .lean();

  return res.render('modules', {
    user,
    modules: modules.map((m) => ({
      code: m.code,
      name: m.name,
      teachers: m.teachers.filter(Boolean).map((t) => ({ name: t.name, email: t.email })),
    })),
  });
});

// GET /modules/:code : page d'un module (AC4.2), 404 si inconnu (AC4.3).
router.get('/modules/:code', requireAuth, (req, res, next) => renderModulePage(req, res, next, req.params.code.trim()));

module.exports = router;
