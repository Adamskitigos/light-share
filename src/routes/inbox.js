const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const User = require('../models/User');
const Email = require('../models/Email');

const router = express.Router();

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

router.get('/inbox', requireAuth, async (req, res, next) => {
  const user = await User.findById(req.session.userId);
  if (!user) {
    // Compte supprimé depuis la connexion : on ferme la session.
    return req.session.destroy((err) => (err ? next(err) : res.redirect('/login')));
  }

  // Isolation (AC1.10) : uniquement les emails dont l'utilisateur est destinataire.
  const emails = await Email.find({ to: user._id })
    .sort({ sentAt: -1 }) // AC1.8 : du plus récent au plus ancien
    .populate('from', 'name email')
    .lean();

  const userId = String(user._id);
  const items = emails.map((email) => ({
    id: String(email._id),
    fromName: email.from ? email.from.name : 'Expéditeur inconnu',
    fromEmail: email.from ? email.from.email : '',
    subject: email.subject,
    sentAtIso: email.sentAt.toISOString(),
    sentAtLabel: dateFormatter.format(email.sentAt),
    unread: !email.readBy.some((id) => String(id) === userId),
  }));

  return res.render('inbox', { user, emails: items });
});

module.exports = router;
