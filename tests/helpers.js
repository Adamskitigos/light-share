const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');

const PASSWORD = 'demo1234';

// Démarre une base MongoDB en mémoire pour le fichier de test courant.
function useTestDatabase() {
  let mongod;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }, 120000);

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });
}

async function createUser({ name, email, role = 'etudiant' }) {
  return User.create({ name, email, role, passwordHash: await bcrypt.hash(PASSWORD, 4) });
}

// Renvoie un agent Supertest connecté en tant que `user`.
async function loginAs(user) {
  const agent = request.agent(app);
  const res = await agent.post('/login').type('form').send({ email: user.email, password: PASSWORD });
  if (res.status !== 302) {
    throw new Error(`Connexion de test impossible (${res.status})`);
  }
  return agent;
}

module.exports = { app, useTestDatabase, createUser, loginAs };
