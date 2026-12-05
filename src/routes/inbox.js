const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const User = require('../models/User');
const Email = require('../models/Email');
const { toListItem } = require('../utils/emailView');

const router = express.Router();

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

  // Message de confirmation laissé par l'envoi, affiché une seule fois.
  const flash = req.session.flash || null;
  delete req.session.flash;

  return res.render('inbox', {
    user,
    emails: emails.map((email) => toListItem(email, user._id)),
    flash,
  });
});

module.exports = router;
