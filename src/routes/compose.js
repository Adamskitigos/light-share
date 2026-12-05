const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const User = require('../models/User');
const Email = require('../models/Email');
const { detectTags } = require('../services/tags');

const router = express.Router();

// Forme texte@domaine.extension, sans espace, virgule ni point-virgule.
const EMAIL_FORMAT = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

const MESSAGES = {
  noRecipient: 'Veuillez indiquer au moins un destinataire.',
  invalid: (list) => `Adresse invalide : ${list.join(', ')}`,
  unknown: (list) => `Destinataire inconnu dans LightShare : ${list.join(', ')}`,
  emptyBody: 'Veuillez saisir un message.',
  sent: 'Email envoyé.',
  ignored: (list) => `Adresses ignorées (inconnues dans LightShare) : ${list.join(', ')}`,
};

function asString(value) {
  return typeof value === 'string' ? value : '';
}

// "a@x.fr, b@x.fr,, a@x.fr" -> ["a@x.fr", "b@x.fr"] : espaces retirés, doublons supprimés,
// casse conservée (D2.4).
function parseRecipients(field) {
  const addresses = field.split(',').map((a) => a.trim()).filter(Boolean);
  return [...new Set(addresses)];
}

function renderCompose(res, status, { errors = [], form = {} } = {}) {
  return res.status(status).render('compose', {
    errors,
    form: { to: '', subject: '', body: '', ...form },
  });
}

router.get('/compose', requireAuth, (req, res) => renderCompose(res, 200));

router.post('/emails/send', requireAuth, async (req, res) => {
  // Seuls ces trois champs sont lus : from, sentAt et readBy sont fixés par le serveur (AC2.17).
  const form = {
    to: asString(req.body.to),
    subject: asString(req.body.subject),
    body: asString(req.body.body),
  };

  const addresses = parseRecipients(form.to);
  const errors = [];

  if (addresses.length === 0) {
    errors.push(MESSAGES.noRecipient); // AC2.14
  }
  const invalid = addresses.filter((a) => !EMAIL_FORMAT.test(a));
  if (invalid.length > 0) {
    errors.push(MESSAGES.invalid(invalid)); // AC2.12 : tout l'envoi est refusé
  }
  if (form.body.trim() === '') {
    errors.push(MESSAGES.emptyBody); // AC2.16 (D2.6)
  }
  if (errors.length > 0) {
    return renderCompose(res, 400, { errors, form });
  }

  // Comparaison exacte de l'adresse (D2.4) : le schéma met l'email en minuscules,
  // y compris dans les filtres, donc on revérifie l'égalité stricte.
  const candidates = await User.find({ email: { $in: addresses } }, 'email').lean();
  const userByEmail = new Map(candidates.map((u) => [u.email, u]));
  const known = addresses.filter((a) => userByEmail.has(a));
  const unknown = addresses.filter((a) => !userByEmail.has(a));

  if (known.length === 0) {
    return renderCompose(res, 400, { errors: [MESSAGES.unknown(unknown)], form }); // AC2.10
  }

  const subject = form.subject.trim(); // AC2.15 : objet vide accepté (D2.5)
  // Sprint 3 : tags calculés avant l'enregistrement, puis stockés.
  const { tags, isImportant } = detectTags({ subject, body: form.body });

  await Email.create({
    from: req.session.userId,
    to: known.map((a) => userByEmail.get(a)._id), // AC2.9 : un seul document (D2.9)
    subject,
    body: form.body,
    sentAt: new Date(),
    readBy: [],
    tags,
    isImportant,
  });

  // Message affiché une seule fois sur /inbox (AC2.8), avec l'avertissement de D2.3 (AC2.11).
  req.session.flash = {
    success: MESSAGES.sent,
    warning: unknown.length > 0 ? MESSAGES.ignored(unknown) : null,
  };
  return res.redirect('/inbox');
});

module.exports = router;
