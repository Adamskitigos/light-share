// Laisse passer les utilisateurs connectés, redirige les autres vers /login (AC1.6).
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.redirect('/login');
}

module.exports = requireAuth;
