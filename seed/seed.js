require('dotenv').config({ quiet: true });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');

const DEMO_PASSWORD = 'demo1234';
const SALT_ROUNDS = 10;

// Données fictives. Les emails sont en minuscules (voir D10 dans docs/exigences.md).
const users = [
  { name: 'Claire Martin', email: 'claire.martin@lightshare.test', role: 'enseignant' },
  { name: 'Hugo Bernard', email: 'hugo.bernard@lightshare.test', role: 'enseignant' },
  { name: 'Nadia Rousseau', email: 'nadia.rousseau@lightshare.test', role: 'enseignant' },
  { name: 'Alice Durand', email: 'alice.durand@lightshare.test', role: 'etudiant' },
  { name: 'Bastien Leroy', email: 'bastien.leroy@lightshare.test', role: 'etudiant' },
  { name: 'Chloé Petit', email: 'chloe.petit@lightshare.test', role: 'etudiant' },
  { name: 'Yanis Moreau', email: 'yanis.moreau@lightshare.test', role: 'etudiant' },
];

async function seed() {
  const { MONGO_URI } = process.env;
  if (!MONGO_URI) {
    throw new Error('MONGO_URI manquant : copiez .env.example vers .env et renseignez-le.');
  }

  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });

  const docs = await Promise.all(
    users.map(async (u) => ({
      ...u,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS),
    }))
  );

  await User.deleteMany({});
  await User.insertMany(docs);

  console.log(`Seed terminé : ${docs.length} utilisateurs (mot de passe : ${DEMO_PASSWORD})`);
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
