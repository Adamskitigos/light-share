const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();

const MESSAGES = {
  invalidCredentials: 'Email ou mot de passe incorrect.',
  missingFields: 'Veuillez saisir votre email et votre mot de passe.',
};

// Hash factice : un email inconnu coûte le même temps qu'un mot de passe faux.
const DUMMY_HASH = bcrypt.hashSync('lightshare-dummy-password', 10);

function renderLogin(res, status, { error = null, email = '' } = {}) {
  return res.status(status).render('login', { error, email });
}

function asString(value) {
  return typeof value === 'string' ? value : '';
}

router.get('/login', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/inbox'); // AC1.7
  }
  return renderLogin(res, 200);
});

router.post('/login', async (req, res, next) => {
  const email = asString(req.body.email);
  const password = asString(req.body.password);

  if (!email || !password) {
    return renderLogin(res, 400, { error: MESSAGES.missingFields, email }); // AC1.5
  }

  // Comparaison exacte de l'email, sans normalisation (D10, AC1.4) :
  // le schéma met l'email en minuscules, y compris dans les filtres de recherche.
  const found = await User.findOne({ email });
  const user = found && found.email === email ? found : null;

  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !passwordOk) {
    // Même message pour un email inconnu et un mot de passe faux (D3).
    return renderLogin(res, 401, { error: MESSAGES.invalidCredentials, email });
  }

  // Nouvel identifiant de session à la connexion (protection contre la fixation de session).
  return req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = String(user._id);
    return req.session.save((saveErr) => {
      if (saveErr) return next(saveErr);
      return res.redirect('/inbox'); // AC1.1
    });
  });
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('lightshare.sid');
    return res.redirect('/login'); // AC1.11
  });
});

module.exports = router;
