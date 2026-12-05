require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const app = require('./app');

const PORT = process.env.PORT || 3000;
const { MONGO_URI } = process.env;

async function start() {
  if (!MONGO_URI) {
    console.error('MONGO_URI manquant : copiez .env.example vers .env et renseignez-le.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log(`MongoDB connecté (base "${mongoose.connection.name}")`);
  } catch (err) {
    console.error('Connexion MongoDB impossible :', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`LightShare démarré sur http://localhost:${PORT}`);
  });
}

start();
