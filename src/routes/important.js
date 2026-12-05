const express = require('express');
const mongoose = require('mongoose');
const requireAuth = require('../middlewares/requireAuth');
const User = require('../models/User');
const Email = require('../models/Email');
const KEYWORDS = require('../config/keywords');
const { toListItem } = require('../utils/emailView');

const router = express.Router();

const TAGS = Object.keys(KEYWORDS);

// Emails importants pour l'utilisateur : son choix s'il en a fait un, sinon les tags.
function importantQuery(userId, tag) {
  const query = {
    to: userId,
    $or: [
      { importanceOverrides: { $elemMatch: { user: userId, important: true } } },
      { isImportant: true, importanceOverrides: { $not: { $elemMatch: { user: userId } } } },
    ],
  };
  if (tag) {
    query.tags = tag;
  }
  return query;
}

router.get('/important', requireAuth, async (req, res, next) => {
  const user = await User.findById(req.session.userId);
  if (!user) {
    return req.session.destroy((err) => (err ? next(err) : res.redirect('/login')));
  }

  const tag = typeof req.query.tag === 'string' ? req.query.tag : '';
  if (tag && !TAGS.includes(tag)) {
    return res.status(400).render('important', { user, emails: [], tags: TAGS, activeTag: '', error: `Tag inconnu : ${tag}` });
  }

  const userId = new mongoose.Types.ObjectId(String(user._id));
  const emails = await Email.find(importantQuery(userId, tag))
    .sort({ sentAt: -1 })
    .populate('from', 'name email')
    .lean();

  return res.render('important', {
    user,
    emails: emails.map((email) => toListItem(email, user._id)),
    tags: TAGS,
    activeTag: tag,
    error: null,
  });
});

module.exports = router;
