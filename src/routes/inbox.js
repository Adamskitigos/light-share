const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const User = require('../models/User');

const router = express.Router();

router.get('/inbox', requireAuth, async (req, res, next) => {
  const user = await User.findById(req.session.userId);
  if (!user) {
    // Compte supprimé depuis la connexion : on ferme la session.
    return req.session.destroy((err) => (err ? next(err) : res.redirect('/login')));
  }
  return res.render('inbox', { user });
});

module.exports = router;
