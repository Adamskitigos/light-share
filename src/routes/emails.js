const express = require('express');
const mongoose = require('mongoose');
const requireAuth = require('../middlewares/requireAuth');
const Email = require('../models/Email');
const { formatDate } = require('../utils/format');
const { IMPORTANCE_CHOICES, importanceFor } = require('../services/importance');

const router = express.Router();

// Même réponse pour un email inexistant, mal identifié ou appartenant à un autre (D2.1).
function notFound(res) {
  return res.status(404).render('not-found');
}

function person(user) {
  return user ? { name: user.name, email: user.email } : { name: 'Utilisateur supprimé', email: '' };
}

router.get('/emails/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return notFound(res); // AC2.4 : identifiant mal formé
  }

  const userId = req.session.userId;

  // Isolation (AC2.3) : le filtre ne renvoie l'email qu'à son expéditeur ou à ses destinataires.
  const email = await Email.findOne({ _id: id, $or: [{ from: userId }, { to: userId }] })
    .populate('from', 'name email')
    .populate('to', 'name email')
    .lean();

  if (!email) {
    return notFound(res);
  }

  // AC2.2 : seul un destinataire marque l'email comme lu ($addToSet évite les doublons).
  // AC2.5 : l'expéditeur qui n'est pas destinataire ne modifie pas readBy.
  const isRecipient = email.to.some((u) => u && String(u._id) === userId);
  if (isRecipient) {
    await Email.updateOne({ _id: email._id }, { $addToSet: { readBy: userId } });
  }

  return res.render('email', {
    email: {
      id: String(email._id),
      tags: email.tags || [],
      importance: importanceFor(email, userId),
      canSetImportance: isRecipient,
      from: person(email.from),
      to: email.to.map(person),
      subject: email.subject,
      body: email.body,
      sentAtIso: email.sentAt.toISOString(),
      sentAtLabel: formatDate(email.sentAt),
    },
  });
});

// Forcer « important » / « non important », ou revenir aux tags ('auto').
// Réservé aux destinataires : pour tout autre utilisateur, même 404 que l'email inexistant.
router.post('/emails/:id/importance', requireAuth, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return notFound(res);
  }

  const userId = new mongoose.Types.ObjectId(String(req.session.userId));
  const email = await Email.findOne({ _id: id, to: userId }, '_id').lean();
  if (!email) {
    return notFound(res);
  }

  const choice = typeof req.body.importance === 'string' ? req.body.importance : '';
  if (!IMPORTANCE_CHOICES.includes(choice)) {
    return res.status(400).render('not-found', { heading: 'Choix invalide', message: 'Valeur d\'importance inconnue.' });
  }

  // Un seul choix par utilisateur : on retire l'ancien, puis on enregistre le nouveau.
  await Email.updateOne({ _id: email._id }, { $pull: { importanceOverrides: { user: userId } } });
  if (choice !== 'auto') {
    await Email.updateOne(
      { _id: email._id },
      { $push: { importanceOverrides: { user: userId, important: choice === 'important' } } }
    );
  }

  return res.redirect(`/emails/${email._id}`);
});

module.exports = router;
