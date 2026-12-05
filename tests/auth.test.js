/**
 * Critères d'acceptation du Sprint 1 liés à la connexion et à la session.
 * Voir docs/exigences.md. AC1.8 à AC1.10 (contenu de la boîte) seront
 * testés avec le modèle des emails.
 *
 * Contrat de vue utilisé par ces tests : le message d'erreur de la page de
 * connexion est placé dans un élément portant id="login-error".
 */
process.env.SESSION_SECRET = 'secret-de-test';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');

const STUDENT_A = {
  name: 'Étudiant A',
  email: 'etudiant.a@lightshare.test',
  password: 'demo1234',
};

let mongod;

function sessionsCount() {
  return mongoose.connection.db.collection('sessions').countDocuments();
}

function loginErrorMessage(html) {
  const match = html.match(/id="login-error"[^>]*>([\s\S]*?)</);
  return match ? match[1].trim() : null;
}

function login(agent, email, password) {
  return agent.post('/login').type('form').send({ email, password });
}

// Vérifie que l'agent n'a pas de session authentifiée.
async function expectNotAuthenticated(agent) {
  const res = await agent.get('/inbox');
  expect(res.status).toBe(302);
  expect(res.headers.location).toBe('/login');
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await User.create({
    name: STUDENT_A.name,
    email: STUDENT_A.email,
    passwordHash: await bcrypt.hash(STUDENT_A.password, 10),
    role: 'etudiant',
  });
});

afterEach(async () => {
  jest.useRealTimers();
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

describe('Sprint 1 — connexion', () => {
  test('AC1.1 — connexion réussie : session en base, redirection vers /inbox', async () => {
    const agent = request.agent(app);

    const res = await login(agent, STUDENT_A.email, STUDENT_A.password);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/inbox');
    expect(await sessionsCount()).toBe(1);

    const inbox = await agent.get('/inbox');
    expect(inbox.status).toBe(200);
  });

  test('AC1.2 — mot de passe faux : 401, message d\'erreur, pas de session', async () => {
    const agent = request.agent(app);

    const res = await login(agent, STUDENT_A.email, 'mauvais-mot-de-passe');

    expect(res.status).toBe(401);
    expect(loginErrorMessage(res.text)).toBeTruthy();
    await expectNotAuthenticated(agent);
  });

  test('AC1.3 — email inconnu : 401, même message que pour un mot de passe faux', async () => {
    const agent = request.agent(app);

    const unknown = await login(agent, 'inconnu@lightshare.test', 'demo1234');
    const wrongPassword = await login(agent, STUDENT_A.email, 'mauvais-mot-de-passe');

    expect(unknown.status).toBe(401);
    expect(loginErrorMessage(unknown.text)).toBeTruthy();
    expect(loginErrorMessage(unknown.text)).toBe(loginErrorMessage(wrongPassword.text));
    await expectNotAuthenticated(agent);
  });

  test.each([
    ['en majuscules', STUDENT_A.email.toUpperCase()],
    ['entouré d\'espaces', `  ${STUDENT_A.email}  `],
  ])('AC1.4 — email %s : comparé tel quel, refusé comme un email inconnu', async (_label, email) => {
    const agent = request.agent(app);

    const res = await login(agent, email, STUDENT_A.password);
    const unknown = await login(request(app), 'inconnu@lightshare.test', 'demo1234');

    expect(res.status).toBe(401);
    expect(loginErrorMessage(res.text)).toBe(loginErrorMessage(unknown.text));
    await expectNotAuthenticated(agent);
  });

  test.each([
    ['email vide', '', STUDENT_A.password],
    ['mot de passe vide', STUDENT_A.email, ''],
    ['les deux champs vides', '', ''],
  ])('AC1.5 — %s : 400, message d\'erreur, pas de session', async (_label, email, password) => {
    const agent = request.agent(app);

    const res = await login(agent, email, password);

    expect(res.status).toBe(400);
    expect(loginErrorMessage(res.text)).toBeTruthy();
    await expectNotAuthenticated(agent);
  });

  test('AC1.6 — /inbox sans être connecté : redirection vers /login', async () => {
    const res = await request(app).get('/inbox');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('AC1.7 — utilisateur déjà connecté qui ouvre /login : redirection vers /inbox', async () => {
    const agent = request.agent(app);
    await login(agent, STUDENT_A.email, STUDENT_A.password);

    const res = await agent.get('/login');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/inbox');
  });

  test('AC1.11 — déconnexion : session détruite en base, redirection vers /login', async () => {
    const agent = request.agent(app);
    await login(agent, STUDENT_A.email, STUDENT_A.password);
    expect(await sessionsCount()).toBe(1);

    const res = await agent.post('/logout');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
    expect(await sessionsCount()).toBe(0);
    await expectNotAuthenticated(agent);
  });

  test('AC1.12 — session expirée après 60 minutes : redirection vers /login', async () => {
    // Seule l'horloge (Date) est simulée ; les timers restent réels pour Express et MongoDB.
    jest.useFakeTimers({
      now: Date.now(),
      doNotFake: [
        'hrtime', 'nextTick', 'performance', 'queueMicrotask',
        'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval',
        'setTimeout', 'clearTimeout',
      ],
    });
    const agent = request.agent(app);
    await login(agent, STUDENT_A.email, STUDENT_A.password);

    jest.setSystemTime(Date.now() + 61 * 60 * 1000);

    await expectNotAuthenticated(agent);
  });
});
