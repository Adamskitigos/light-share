require('dotenv').config({ quiet: true });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Email = require('../src/models/Email');
const Module = require('../src/models/Module');
const { detectTags } = require('../src/services/tags');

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

// 20 emails ordinaires, puis 8 emails pour le Sprint 3 et 6 pour le Sprint 4. `ago` est l'ancienneté en heures par rapport à l'exécution du seed.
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

  // Sprint 3 : 8 emails couvrant les cas AC3.x (tags attendus en commentaire).
  // AC3.4 « partiel » -> Examen
  { from: 'c', to: ['a', 'b', 'ch', 'y'], ago: 4, subject: 'Partiel de programmation web', body: 'Bonjour,\n\nLe partiel se déroulera mardi à 9 h.\n\nClaire Martin', readBy: [] },
  // AC3.6 « CC » dans le sujet -> Examen
  { from: 'h', to: ['a', 'ch'], ago: 7, subject: 'CC de mathématiques jeudi', body: 'Bonjour,\n\nApportez une calculatrice.\n\nHugo Bernard', readBy: ['ch'] },
  // « changement de salle » -> Cours
  { from: 'n', to: ['a', 'b'], ago: 10, subject: 'Changement de salle', body: 'Bonjour,\n\nRendez-vous en B204 mercredi.\n\nNadia Rousseau', readBy: [] },
  // « date limite » et « dépôt » -> Échéance
  { from: 'c', to: ['a', 'b', 'ch', 'y'], ago: 14, subject: 'Date limite de dépôt du projet', body: 'Bonjour,\n\nDéposez votre projet sur la plateforme vendredi au plus tard.\n\nClaire Martin', readBy: ['y'] },
  // AC3.10 deux tags -> Examen et Échéance
  { from: 'h', to: ['a', 'y'], ago: 18, subject: 'Partiel et date limite', body: 'Bonjour,\n\nLe partiel a lieu le 12. Date limite pour le projet : le 20.\n\nHugo Bernard', readBy: [] },
  // AC3.7 « accord » seul -> aucun tag
  { from: 'b', to: ['a'], ago: 22, subject: 'Accord pour la réunion', body: 'Je suis d\'accord avec la proposition.\n\nBastien', readBy: [] },
  // AC3.8 « EXAMENS » au pluriel et en majuscules -> Examen
  { from: 'n', to: ['a', 'b', 'ch', 'y'], ago: 40, subject: 'EXAMENS DE JANVIER', body: 'Bonjour,\n\nVoici le calendrier.\n\nNadia Rousseau', readBy: ['a', 'b'] },
  // AC3.9 « Epreuve » sans accent -> Examen
  { from: 'c', to: ['b', 'ch'], ago: 55, subject: 'Epreuve de physique', body: 'Bonjour,\n\nMerci d\'arriver quinze minutes en avance.\n\nClaire Martin', readBy: [] },

  // Sprint 4 : 6 emails qui citent des modules (module(s) cité(s) en commentaire).
  // Code de INF201
  { from: 'c', to: ['a', 'b', 'ch', 'y'], ago: 6, subject: 'INF201 : supports de la séance 3', body: 'Bonjour,\n\nLes diapositives sont en ligne.\n\nClaire Martin', readBy: [] },
  // Nom de INF201
  { from: 'c', to: ['a', 'b'], ago: 16, subject: 'Programmation web : projet final', body: 'Bonjour,\n\nLe sujet du projet final est disponible.\n\nClaire Martin', readBy: ['b'] },
  // Code de INF305
  { from: 'c', to: ['a', 'ch'], ago: 28, subject: 'INF305 : corrigé disponible', body: 'Bonjour,\n\nLe corrigé des exercices est en ligne.\n\nClaire Martin', readBy: [] },
  // Nom de INF305 (en majuscules, sans accent)
  { from: 'c', to: ['b', 'y'], ago: 34, subject: 'BASES DE DONNEES : exercices supplémentaires', body: 'Bonjour,\n\nVoici une nouvelle série d\'exercices.\n\nClaire Martin', readBy: [] },
  // INF201 et INF305 : cite les deux modules de Claire
  { from: 'c', to: ['a', 'b', 'ch', 'y'], ago: 44, subject: 'Programmation web et INF305 : planning commun', body: 'Bonjour,\n\nLes deux modules partagent le même planning ce mois-ci.\n\nClaire Martin', readBy: ['ch'] },
  // Code de MAT101 (Hugo n'enseigne que ce module : tous ses emails y figurent)
  { from: 'h', to: ['a', 'y'], ago: 64, subject: 'MAT101 : feuille d\'exercices 4', body: 'Bonjour,\n\nLa feuille 4 est disponible.\n\nHugo Bernard', readBy: ['a'] },
];

// Sprint 4 : 4 modules fictifs. Claire enseigne deux modules ; PRJ400 n'a pas d'enseignant.
const modules = [
  { code: 'INF201', name: 'Programmation web', teachers: ['c'] },
  { code: 'INF305', name: 'Bases de données', teachers: ['c'] },
  { code: 'MAT101', name: 'Analyse', teachers: ['h'] },
  { code: 'PRJ400', name: 'Projet tutoré', teachers: [] },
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

  await Module.deleteMany({});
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
      ...detectTags({ subject: e.subject, body: e.body }), // tags et isImportant (Sprint 3)
    }))
  );

  await Module.insertMany(modules.map((m) => ({ ...m, teachers: ids(m.teachers) })));

  console.log(`Seed terminé : ${docs.length} utilisateurs, ${emails.length} emails, ${modules.length} modules (mot de passe : ${DEMO_PASSWORD})`);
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
