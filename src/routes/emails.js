const express = require('express');
const mongoose = require('mongoose');
const requireAuth = require('../middlewares/requireAuth');
const Email = require('../models/Email');
const { formatDate } = require('../utils/format');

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
      from: person(email.from),
      to: email.to.map(person),
      subject: email.subject,
      body: email.body,
      sentAtIso: email.sentAt.toISOString(),
      sentAtLabel: formatDate(email.sentAt),
    },
  });
});

module.exports = router;
