/**
 * Sprint 2 — lecture d'un email : AC2.1 à AC2.6 (GET /emails/:id).
 * Voir docs/exigences.md.
 *
 * Contrat de vue : le corps de l'email est dans un élément id="email-body".
 */
const mongoose = require('mongoose');
const request = require('supertest');
const Email = require('../src/models/Email');
const { app, useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

let prof;
let alice;
let bob;
let chloe;

beforeEach(async () => {
  prof = await createUser({ name: 'Prof Test', email: 'prof@lightshare.test', role: 'enseignant' });
  alice = await createUser({ name: 'Alice Test', email: 'alice@lightshare.test' });
  bob = await createUser({ name: 'Bob Test', email: 'bob@lightshare.test' });
  chloe = await createUser({ name: 'Chloé Test', email: 'chloe@lightshare.test' });
});

function createEmail(fields = {}) {
  return Email.create({
    from: prof._id,
    to: [alice._id],
    subject: 'Planning du semestre',
    body: 'Bonjour,\nVoici le planning.\nCordialement',
    ...fields,
  });
}

async function readByIds(email) {
  const fresh = await Email.findById(email._id).lean();
  return fresh.readBy.map(String);
}

describe('Sprint 2 — GET /emails/:id', () => {
  test('AC2.1 — affiche expéditeur, destinataires, objet, date et corps', async () => {
    const email = await createEmail({ to: [alice._id, chloe._id] });

    const res = await (await loginAs(alice)).get(`/emails/${email.id}`);

    expect(res.status).toBe(200);
    expect(res.text).toContain('Prof Test');
    expect(res.text).toContain('prof@lightshare.test');
    expect(res.text).toContain('Alice Test');
    expect(res.text).toContain('chloe@lightshare.test');
    expect(res.text).toContain('Planning du semestre');
    expect(res.text).toMatch(/<time[^>]*datetime="\d{4}-\d{2}-\d{2}T/);
    // Retours à la ligne conservés dans le corps.
    expect(res.text).toMatch(/id="email-body"[^>]*>Bonjour,\nVoici le planning.\nCordialement</);
    expect(res.text).toMatch(/href="\/inbox"/);
  });

  test('AC2.1 — l\'objet, le corps et les noms sont échappés', async () => {
    const email = await createEmail({ subject: '<b>gras</b>', body: '<script>alert(1)</script>' });

    const res = await (await loginAs(alice)).get(`/emails/${email.id}`);

    expect(res.text).not.toContain('<script>alert(1)');
    expect(res.text).not.toContain('<b>gras</b>');
    expect(res.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  test('AC2.2 — ouvrir l\'email l\'ajoute une seule fois à readBy et le retire des non lus', async () => {
    const email = await createEmail();
    const agent = await loginAs(alice);

    await agent.get(`/emails/${email.id}`);
    await agent.get(`/emails/${email.id}`);

    expect(await readByIds(email)).toEqual([alice.id]);
    const inbox = await agent.get('/inbox');
    expect(inbox.text).toMatch(new RegExp(`data-email-id="${email.id}"[^>]*data-unread="false"`));
  });

  test('AC2.2 — le statut ne change pas pour les autres destinataires', async () => {
    const email = await createEmail({ to: [alice._id, chloe._id] });

    await (await loginAs(alice)).get(`/emails/${email.id}`);

    expect(await readByIds(email)).not.toContain(chloe.id);
  });

  test('AC2.3 — ouvrir l\'email d\'un autre : 404 identique à un email inexistant, rien n\'est révélé', async () => {
    const email = await createEmail({ subject: 'Objet confidentiel', body: 'Corps confidentiel' });
    const agent = await loginAs(bob);

    const res = await agent.get(`/emails/${email.id}`);
    const missing = await agent.get(`/emails/${new mongoose.Types.ObjectId()}`);

    expect(res.status).toBe(404);
    expect(res.text).not.toContain('Objet confidentiel');
    expect(res.text).not.toContain('Corps confidentiel');
    expect(res.text).not.toContain('Prof Test');
    expect(res.text).toBe(missing.text);
    expect(await readByIds(email)).toEqual([]);
  });

  test.each([
    ['identifiant valide absent de la base', () => String(new mongoose.Types.ObjectId())],
    ['identifiant mal formé', () => 'abc'],
    ['identifiant de 12 caractères', () => 'aaaaaaaaaaaa'],
    ['identifiant avec caractères spéciaux', () => '%24ne'],
  ])('AC2.4 — %s : 404 sans erreur serveur', async (_label, makeId) => {
    const res = await (await loginAs(alice)).get(`/emails/${makeId()}`);

    expect(res.status).toBe(404);
  });

  test('AC2.5 — l\'expéditeur peut relire son email, sans modifier readBy', async () => {
    const email = await createEmail();

    const res = await (await loginAs(prof)).get(`/emails/${email.id}`);

    expect(res.status).toBe(200);
    expect(res.text).toContain('Planning du semestre');
    expect(await readByIds(email)).toEqual([]);
  });

  test('AC2.5 — expéditeur et destinataire : la règle de lecture s\'applique', async () => {
    const email = await createEmail({ from: alice._id, to: [alice._id, bob._id] });

    await (await loginAs(alice)).get(`/emails/${email.id}`);

    expect(await readByIds(email)).toEqual([alice.id]);
  });

  test('AC2.6 — sans être connecté : redirection vers /login', async () => {
    const email = await createEmail();

    const res = await request(app).get(`/emails/${email.id}`);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
    expect(await readByIds(email)).toEqual([]);
  });

  test('Convention — chaque email de /inbox est un lien vers sa page de lecture', async () => {
    const email = await createEmail();

    const res = await (await loginAs(alice)).get('/inbox');

    expect(res.text).toContain(`href="/emails/${email.id}"`);
  });
});
