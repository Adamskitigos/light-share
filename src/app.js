const path = require('path');
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const { MongoStore } = require('connect-mongo');

const authRoutes = require('./routes/auth');
const inboxRoutes = require('./routes/inbox');
const emailRoutes = require('./routes/emails');
const composeRoutes = require('./routes/compose');
const importantRoutes = require('./routes/important');
const searchRoutes = require('./routes/search');

const SESSION_DURATION_MS = 60 * 60 * 1000; // 60 minutes (D9)

// Le store attend que Mongoose soit connecté : app.js reste utilisable sans base (tests, /health).
function mongoClientPromise() {
  return new Promise((resolve) => {
    if (mongoose.connection.readyState === 1) {
      resolve(mongoose.connection.getClient());
    } else {
      mongoose.connection.once('connected', () => resolve(mongoose.connection.getClient()));
    }
  });
}

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Avant le middleware de session : ne dépend ni de MongoDB ni de SESSION_SECRET.
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Formulaires uniquement : extended: false n'accepte que des chaînes (ni objet ni opérateur MongoDB).
app.use(express.urlencoded({ extended: false }));
// Express 5 laisse req.body à undefined pour un autre format (JSON…) : on le traite comme un
// formulaire vide, pour que les routes répondent 400 au lieu de planter (500 avec trace d'erreur).
app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  next();
});

app.use(
  session({
    name: 'lightshare.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true, // expiration après 60 minutes d'inactivité
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_DURATION_MS,
    },
    store: MongoStore.create({
      clientPromise: mongoClientPromise(),
      collectionName: 'sessions',
      ttl: SESSION_DURATION_MS / 1000,
    }),
  })
);

app.use(authRoutes);
app.use(inboxRoutes);
app.use(composeRoutes);
app.use(importantRoutes);
app.use(searchRoutes);
app.use(emailRoutes);

module.exports = app;
