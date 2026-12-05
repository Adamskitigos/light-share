/**
 * Critères AC1.8 à AC1.10 : consultation de la boîte de réception.
 * Voir docs/exigences.md.
 *
 * Contrat de vue utilisé par ces tests : chaque email de la liste est un
 * élément portant data-email-id="<id>" et data-unread="true|false".
 */
const Email = require('../src/models/Email');
const { useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

const HOUR = 60 * 60 * 1000;

function hoursAgo(h) {
  return new Date(Date.now() - h * HOUR);
}

// Identifiants des emails dans l'ordre d'affichage.
function listedIds(html) {
  return [...html.matchAll(/data-email-id="([^"]+)"/g)].map((m) => m[1]);
}

function unreadFlag(html, id) {
  const match = html.match(new RegExp(`data-email-id="${id}"[^>]*data-unread="(true|false)"`));
  return match ? match[1] : null;
}

let teacher;
let alice;
let bob;

beforeEach(async () => {
  teacher = await createUser({ name: 'Prof Test', email: 'prof@lightshare.test', role: 'enseignant' });
  alice = await createUser({ name: 'Alice Test', email: 'alice@lightshare.test' });
  bob = await createUser({ name: 'Bob Test', email: 'bob@lightshare.test' });
});

describe('Sprint 1 — GET /inbox', () => {
  test('AC1.8 — emails triés du plus récent au plus ancien', async () => {
    const old = await Email.create({ from: teacher._id, to: [alice._id], subject: 'Ancien', body: '…', sentAt: hoursAgo(48) });
    const recent = await Email.create({ from: teacher._id, to: [alice._id], subject: 'Récent', body: '…', sentAt: hoursAgo(1) });
    const middle = await Email.create({ from: bob._id, to: [alice._id], subject: 'Milieu', body: '…', sentAt: hoursAgo(5) });

    const res = await (await loginAs(alice)).get('/inbox');

    expect(res.status).toBe(200);
    expect(listedIds(res.text)).toEqual([recent.id, middle.id, old.id]);
  });

  test('AC1.8 — affiche l\'expéditeur, l\'objet et la date', async () => {
    await Email.create({ from: teacher._id, to: [alice._id], subject: 'Planning du semestre', body: '…', sentAt: hoursAgo(2) });

    const res = await (await loginAs(alice)).get('/inbox');

    expect(res.text).toContain('Prof Test');
    expect(res.text).toContain('Planning du semestre');
    expect(res.text).toMatch(/<time[^>]*datetime="\d{4}-\d{2}-\d{2}T/);
  });

  test('AC1.8 — distingue les emails lus et non lus', async () => {
    const read = await Email.create({ from: teacher._id, to: [alice._id], subject: 'Lu', body: '…', readBy: [alice._id] });
    const unread = await Email.create({ from: teacher._id, to: [alice._id], subject: 'Non lu', body: '…' });

    const res = await (await loginAs(alice)).get('/inbox');

    expect(unreadFlag(res.text, read.id)).toBe('false');
    expect(unreadFlag(res.text, unread.id)).toBe('true');
  });

  test('AC1.8 — "lu" dépend de l\'utilisateur : lu par Bob reste non lu pour Alice', async () => {
    const shared = await Email.create({ from: teacher._id, to: [alice._id, bob._id], subject: 'Commun', body: '…', readBy: [bob._id] });

    const aliceInbox = await (await loginAs(alice)).get('/inbox');
    const bobInbox = await (await loginAs(bob)).get('/inbox');

    expect(unreadFlag(aliceInbox.text, shared.id)).toBe('true');
    expect(unreadFlag(bobInbox.text, shared.id)).toBe('false');
  });

  test('AC1.9 — boîte vide : 200 et message à la place de la liste', async () => {
    const res = await (await loginAs(alice)).get('/inbox');

    expect(res.status).toBe(200);
    expect(listedIds(res.text)).toEqual([]);
    expect(res.text).toContain('id="inbox-empty"');
  });

  test('AC1.10 — isolation : Alice ne voit que ses emails', async () => {
    const forAlice = await Email.create({ from: teacher._id, to: [alice._id], subject: 'Pour Alice', body: '…' });
    const forBob = await Email.create({ from: teacher._id, to: [bob._id], subject: 'Pour Bob', body: 'secret de Bob' });
    const fromAlice = await Email.create({ from: alice._id, to: [bob._id], subject: 'Envoyé par Alice', body: '…' });

    const res = await (await loginAs(alice)).get('/inbox');

    expect(listedIds(res.text)).toEqual([forAlice.id]);
    expect(res.text).not.toContain(forBob.id);
    expect(res.text).not.toContain('Pour Bob');
    expect(res.text).not.toContain(fromAlice.id);
  });

  test('AC1.10 — un email à plusieurs destinataires apparaît chez chacun', async () => {
    const shared = await Email.create({ from: teacher._id, to: [alice._id, bob._id], subject: 'À tous', body: '…' });

    const aliceIds = listedIds((await (await loginAs(alice)).get('/inbox')).text);
    const bobIds = listedIds((await (await loginAs(bob)).get('/inbox')).text);

    expect(aliceIds).toEqual([shared.id]);
    expect(bobIds).toEqual([shared.id]);
  });

  test('Sécurité — les données des emails sont échappées', async () => {
    await Email.create({ from: teacher._id, to: [alice._id], subject: '<script>alert("x")</script>', body: '…' });

    const res = await (await loginAs(alice)).get('/inbox');

    expect(res.text).not.toContain('<script>alert');
    expect(res.text).toContain('&lt;script&gt;');
  });

  test('La page propose la déconnexion', async () => {
    const res = await (await loginAs(alice)).get('/inbox');

    expect(res.text).toMatch(/<form[^>]*method="post"[^>]*action="\/logout"/);
  });
});
