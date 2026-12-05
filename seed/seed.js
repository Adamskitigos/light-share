require('dotenv').config({ quiet: true });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Email = require('../src/models/Email');

const DEMO_PASSWORD = 'demo1234';
const SALT_ROUNDS = 10;

// Données fictives. Les emails sont en minuscules (voir D10 dans docs/exigences.md).
const users = [
  { key: 'c', name: 'Claire Martin', email: 'claire.martin@lightshare.test', role: 'enseignant' },
  { key: 'h', name: 'Hugo Bernard', email: 'hugo.bernard@lightshare.test', role: 'enseignant' },
  { key: 'n', name: 'Nadia Rousseau', email: 'nadia.rousseau@lightshare.test', role: 'enseignant' },
  { key: 'a', name: 'Alice Durand', email: 'alice.durand@lightshare.test', role: 'etudiant' },
  { key: 'b', name: 'Bastien Leroy', email: 'bastien.leroy@lightshare.test', role: 'etudiant' },
  { key: 'ch', name: 'Chloé Petit', email: 'chloe.petit@lightshare.test', role: 'etudiant' },
  { key: 'y', name: 'Yanis Moreau', email: 'yanis.moreau@lightshare.test', role: 'etudiant' },
];

// 20 emails ordinaires. `ago` est l'ancienneté en heures par rapport à l'exécution du seed.
// Les expéditeurs et destinataires sont désignés par la clé `key` des utilisateurs ci-dessus.
const emails = [
  { from: 'c', to: ['a', 'b', 'ch', 'y'], ago: 1, subject: 'Bienvenue dans le module de programmation web', body: 'Bonjour à tous,\n\nLes supports de la première séance sont disponibles sur l\'espace du cours.\n\nClaire Martin', readBy: [] },
  { from: 'b', to: ['a'], ago: 2, subject: 'Notes de la séance de mardi', body: 'Salut Alice,\n\nJe t\'envoie mes notes de mardi, il me manque juste la fin.\n\nBastien', readBy: [] },
  { from: 'h', to: ['a', 'ch'], ago: 3, subject: 'Changement de salle jeudi', body: 'Bonjour,\n\nLa séance de jeudi aura lieu en salle B204.\n\nHugo Bernard', readBy: ['ch'] },
  { from: 'ch', to: ['a', 'y'], ago: 5, subject: 'Pause café après le TD ?', body: 'Ça vous dit un café après le TD de 14 h ?\n\nChloé', readBy: ['a'] },
  { from: 'n', to: ['b', 'y'], ago: 8, subject: 'Lectures conseillées', body: 'Bonjour,\n\nVoici deux chapitres à parcourir pour la semaine prochaine.\n\nNadia Rousseau', readBy: [] },
  { from: 'y', to: ['b'], ago: 12, subject: 'Projet de groupe : répartition', body: 'Salut Bastien,\n\nJe propose de prendre la partie base de données.\n\nYanis', readBy: ['b'] },
  { from: 'c', to: ['a', 'b', 'ch', 'y'], ago: 20, subject: 'Horaires de permanence', body: 'Bonjour,\n\nJe suis disponible le mercredi de 10 h à 12 h au bureau 3.12.\n\nClaire Martin', readBy: ['a', 'y'] },
  { from: 'a', to: ['ch'], ago: 26, subject: 'Livre emprunté', body: 'Coucou Chloé,\n\nJe te rends ton livre demain matin.\n\nAlice', readBy: ['ch'] },
  { from: 'h', to: ['b', 'y'], ago: 30, subject: 'Ressources complémentaires', body: 'Bonjour,\n\nJ\'ai ajouté des exemples de code sur l\'espace du cours.\n\nHugo Bernard', readBy: [] },
  { from: 'b', to: ['y', 'ch'], ago: 36, subject: 'Covoiturage vendredi', body: 'Je pars à 8 h du centre-ville, il reste deux places.\n\nBastien', readBy: ['y'] },
  { from: 'n', to: ['a'], ago: 48, subject: 'Réponse à votre question', body: 'Bonjour Alice,\n\nOui, vous pouvez utiliser la bibliothèque de votre choix.\n\nNadia Rousseau', readBy: ['a'] },
  { from: 'ch', to: ['b'], ago: 60, subject: 'Photos de la sortie', body: 'Voici le lien vers les photos de la sortie de samedi.\n\nChloé', readBy: [] },
  { from: 'c', to: ['ch', 'y'], ago: 72, subject: 'Retour sur la séance', body: 'Bonjour,\n\nMerci pour vos questions pendant la séance, j\'y reviendrai la prochaine fois.\n\nClaire Martin', readBy: ['ch'] },
  { from: 'y', to: ['a'], ago: 84, subject: 'Club informatique', body: 'Salut Alice,\n\nLe club se réunit jeudi soir, tu veux venir ?\n\nYanis', readBy: [] },
  { from: 'h', to: ['a', 'b', 'ch', 'y'], ago: 96, subject: 'Présentation du module réseaux', body: 'Bonjour à tous,\n\nVous trouverez le plan du module sur l\'espace du cours.\n\nHugo Bernard', readBy: ['a', 'b', 'ch', 'y'] },
  { from: 'a', to: ['b', 'y'], ago: 110, subject: 'Salle de travail réservée', body: 'J\'ai réservé la salle de travail lundi de 14 h à 16 h.\n\nAlice', readBy: ['b'] },
  { from: 'n', to: ['ch'], ago: 130, subject: 'Rendez-vous confirmé', body: 'Bonjour Chloé,\n\nJe vous confirme notre rendez-vous de mardi à 11 h.\n\nNadia Rousseau', readBy: ['ch'] },
  { from: 'b', to: ['a'], ago: 150, subject: 'Merci pour ton aide', body: 'Merci pour l\'explication sur les promesses, c\'est plus clair.\n\nBastien', readBy: ['a'] },
  { from: 'c', to: ['y'], ago: 170, subject: 'Accès à la plateforme', body: 'Bonjour Yanis,\n\nVotre accès à la plateforme est maintenant actif.\n\nClaire Martin', readBy: ['y'] },
  { from: 'ch', to: ['a', 'b', 'y'], ago: 200, subject: 'Soirée de rentrée', body: 'La soirée de rentrée a lieu vendredi à 19 h au foyer.\n\nChloé', readBy: ['a', 'b'] },
];

async function seed() {
  const { MONGO_URI } = process.env;
  if (!MONGO_URI) {
    throw new Error('MONGO_URI manquant : copiez .env.example vers .env et renseignez-le.');
  }

  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });

  const docs = await Promise.all(
    users.map(async ({ name, email, role }) => ({
      name,
      email,
      role,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS),
    }))
  );

  await Email.deleteMany({});
  await User.deleteMany({});
  const created = await User.insertMany(docs);

  // insertMany conserve l'ordre : created[i] correspond à users[i].
  const byKey = Object.fromEntries(users.map((u, i) => [u.key, created[i]._id]));
  const ids = (keys) => keys.map((k) => byKey[k]);
  const now = Date.now();

  await Email.insertMany(
    emails.map((e) => ({
      from: byKey[e.from],
      to: ids(e.to),
      subject: e.subject,
      body: e.body,
      sentAt: new Date(now - e.ago * 60 * 60 * 1000),
      readBy: ids(e.readBy),
    }))
  );

  console.log(`Seed terminé : ${docs.length} utilisateurs, ${emails.length} emails (mot de passe : ${DEMO_PASSWORD})`);
  for (const u of users) {
    console.log(`  - ${u.role.padEnd(10)} ${u.email}`);
  }
}

seed()
  .catch((err) => {
    console.error('Échec du seed :', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
