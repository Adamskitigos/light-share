/**
 * Audit sécurité — injection NoSQL (opérateurs MongoDB envoyés à la place d'une chaîne).
 * Attaque visée : POST /login avec { "$ne": null } pour se connecter sans connaître
 * ni l'email ni le mot de passe.
 */
const request = require('supertest');
const Email = require('../src/models/Email');
const { app, useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

let alice;

beforeEach(async () => {
  alice = await createUser({ name: 'Alice Test', email: 'alice@lightshare.test' });
});

// L'attaque a échoué si aucune session authentifiée n'a été créée.
async function expectNoSession(agent) {
  const res = await agent.get('/inbox');
  expect(res.status).toBe(302);
  expect(res.headers.location).toBe('/login');
}

describe('Sécurité — injection NoSQL', () => {
  test('POST /login, formulaire email[$ne]=…&password[$ne]=… : refusé, pas de session', async () => {
    const agent = request.agent(app);

    const res = await agent.post('/login').type('form').send('email[$ne]=x&password[$ne]=x');

    expect(res.status).toBe(400);
    await expectNoSession(agent);
  });

  test('POST /login, corps JSON { "$ne": null } : refusé proprement (400), pas de session', async () => {
    const agent = request.agent(app);

    const res = await agent.post('/login').set('Content-Type', 'application/json')
      .send(JSON.stringify({ email: { $ne: null }, password: { $ne: null } }));

    expect(res.status).toBe(400);
    expect(res.text).not.toMatch(/TypeError|at .*\.js:\d+/); // pas de trace d'erreur renvoyée
    await expectNoSession(agent);
  });

  test('POST /emails/send et /emails/:id/importance en JSON : refusés proprement, rien d\'enregistré', async () => {
    const agent = await loginAs(alice);
    const email = await Email.create({ from: alice._id, to: [alice._id], subject: 'x', body: 'x' });

    const send = await agent.post('/emails/send').set('Content-Type', 'application/json')
      .send(JSON.stringify({ to: { $ne: null }, body: 'x' }));
    const importance = await agent.post(`/emails/${email.id}/importance`).set('Content-Type', 'application/json')
      .send(JSON.stringify({ importance: { $ne: null } }));

    expect(send.status).toBe(400);
    expect(importance.status).toBe(400);
    expect(await Email.countDocuments()).toBe(1);
    expect((await Email.findById(email._id).lean()).importanceOverrides).toEqual([]);
  });

  test.each([
    ['/important?tag[$ne]=x'],
    ['/search?module[$ne]=x'],
    [`/emails/${encodeURIComponent('{"$ne":null}')}`],
  ])('GET %s : l\'opérateur n\'atteint pas la requête', async (path) => {
    const other = await createUser({ name: 'Bob', email: 'bob@lightshare.test' });
    await Email.create({ from: other._id, to: [other._id], subject: 'Secret de Bob', body: 'Convocation' });

    const res = await (await loginAs(alice)).get(path);

    expect(res.status).toBeLessThan(500);
    expect(res.text).not.toContain('Secret de Bob');
  });
});

