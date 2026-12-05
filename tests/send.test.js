/**
 * Sprint 2 — envoi d'un email : AC2.6 à AC2.18 (GET /compose, POST /emails/send).
 * Voir docs/exigences.md. La page « Envoyés » (AC2.19 à AC2.21) n'est pas encore codée.
 *
 * Contrats de vue : erreurs du formulaire dans id="compose-error",
 * messages après envoi dans id="flash-success" et id="flash-warning".
 */
const request = require('supertest');
const Email = require('../src/models/Email');
const { app, useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

let alice;
let bob;
let chloe;
let dan;

beforeEach(async () => {
  alice = await createUser({ name: 'Alice Test', email: 'alice@lightshare.test' });
  bob = await createUser({ name: 'Bob Test', email: 'bob@lightshare.test' });
  chloe = await createUser({ name: 'Chloé Test', email: 'chloe@lightshare.test' });
  dan = await createUser({ name: 'Dan Test', email: 'dan@lightshare.test' });
});

function send(agent, fields) {
  return agent.post('/emails/send').type('form').send({ subject: 'Objet', body: 'Corps', ...fields });
}

function composeError(html) {
  const match = html.match(/id="compose-error"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/);
  return match ? match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : null;
}

function flash(html, kind) {
  const match = html.match(new RegExp(`id="flash-${kind}"[^>]*>([^<]*)<`));
  return match ? match[1].trim() : null;
}

function listedIds(html) {
  return [...html.matchAll(/data-email-id="([^"]+)"/g)].map((m) => m[1]);
}

const ids = (list) => list.map(String);

// Vérifie un refus : 400, message, champs conservés, rien d'enregistré.
async function expectRejected(res, message) {
  expect(res.status).toBe(400);
  expect(composeError(res.text)).toContain(message);
  expect(await Email.countDocuments()).toBe(0);
}

describe('Sprint 2 — envoi d\'un email', () => {
  test.each([
    ['GET /compose', (agent) => agent.get('/compose')],
    ['POST /emails/send', (agent) => send(agent, { to: 'bob@lightshare.test' })],
  ])('AC2.6 — %s sans être connecté : redirection vers /login, rien d\'enregistré', async (_label, call) => {
    const res = await call(request(app));

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
    expect(await Email.countDocuments()).toBe(0);
  });

  test('AC2.7 — formulaire d\'envoi avec destinataires, objet et message ; lien depuis /inbox', async () => {
    const agent = await loginAs(alice);

    const form = await agent.get('/compose');
    const inbox = await agent.get('/inbox');

    expect(form.status).toBe(200);
    expect(form.text).toMatch(/<form[^>]*method="post"[^>]*action="\/emails\/send"/);
    expect(form.text).toMatch(/name="to"/);
    expect(form.text).toMatch(/name="subject"/);
    expect(form.text).toMatch(/name="body"/);
    expect(inbox.text).toMatch(/href="\/compose"[^>]*>Nouveau message</);
  });

  test('AC2.8 — envoi réussi : un email enregistré, redirection vers /inbox avec « Email envoyé. »', async () => {
    const agent = await loginAs(alice);
    const before = Date.now();

    const res = await send(agent, { to: 'bob@lightshare.test', subject: 'Révisions', body: 'Ligne 1\nLigne 2' });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/inbox');
    const emails = await Email.find().lean();
    expect(emails).toHaveLength(1);
    const [email] = emails;
    expect(String(email.from)).toBe(alice.id);
    expect(ids(email.to)).toEqual([bob.id]);
    expect(email.subject).toBe('Révisions');
    expect(email.body).toBe('Ligne 1\nLigne 2');
    expect(email.readBy).toEqual([]);
    expect(email.sentAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(email.sentAt.getTime()).toBeLessThanOrEqual(Date.now());

    const inbox = await agent.get('/inbox');
    expect(flash(inbox.text, 'success')).toBe('Email envoyé.');
    expect(listedIds(inbox.text)).not.toContain(String(email._id));
    const again = await agent.get('/inbox');
    expect(flash(again.text, 'success')).toBeNull();
  });

  test('AC2.8 — l\'email apparaît en tête de la boîte du destinataire, non lu, et pas chez un tiers', async () => {
    await createOlderEmailFor(bob);
    await send(await loginAs(alice), { to: 'bob@lightshare.test', subject: 'Objet du test AC2.8' });
    const sent = await Email.findOne({ subject: 'Objet du test AC2.8' });

    const bobInbox = await (await loginAs(bob)).get('/inbox');
    const danInbox = await (await loginAs(dan)).get('/inbox');

    expect(listedIds(bobInbox.text)[0]).toBe(sent.id);
    expect(bobInbox.text).toMatch(new RegExp(`data-email-id="${sent.id}"[^>]*data-unread="true"`));
    expect(listedIds(danInbox.text)).not.toContain(sent.id);
    expect(danInbox.text).not.toContain('Objet du test AC2.8');
  });

  test('AC2.9 — plusieurs destinataires : un seul email, doublons retirés, visible chez chacun', async () => {
    const agent = await loginAs(alice);

    const res = await send(agent, { to: 'bob@lightshare.test, chloe@lightshare.test,bob@lightshare.test' });

    expect(res.status).toBe(302);
    const emails = await Email.find().lean();
    expect(emails).toHaveLength(1);
    expect(ids(emails[0].to)).toEqual([bob.id, chloe.id]);
    const id = String(emails[0]._id);
    expect(listedIds((await (await loginAs(bob)).get('/inbox')).text)).toEqual([id]);
    expect(listedIds((await (await loginAs(chloe)).get('/inbox')).text)).toEqual([id]);
    expect(listedIds((await (await loginAs(dan)).get('/inbox')).text)).toEqual([]);
  });

  test('AC2.9 — l\'expéditeur peut s\'inclure dans les destinataires', async () => {
    const agent = await loginAs(alice);

    await send(agent, { to: 'alice@lightshare.test, bob@lightshare.test' });

    const email = await Email.findOne().lean();
    expect(listedIds((await agent.get('/inbox')).text)).toEqual([String(email._id)]);
  });

  test('AC2.10 — destinataire inexistant : 400, message, champs conservés, rien d\'enregistré', async () => {
    const agent = await loginAs(alice);

    const res = await send(agent, { to: 'inconnu@lightshare.test', subject: 'Mon objet', body: 'Mon texte' });

    await expectRejected(res, 'Destinataire inconnu dans LightShare : inconnu@lightshare.test');
    expect(res.text).toContain('value="inconnu@lightshare.test"');
    expect(res.text).toContain('value="Mon objet"');
    expect(res.text).toContain('>Mon texte</textarea>');
  });

  test('AC2.10 — uniquement des adresses inconnues : toutes listées dans le message', async () => {
    const res = await send(await loginAs(alice), { to: 'x@lightshare.test, y@lightshare.test' });

    await expectRejected(res, 'Destinataire inconnu dans LightShare : x@lightshare.test, y@lightshare.test');
  });

  test('AC2.11 — un destinataire inconnu parmi d\'autres : envoi aux existants, avertissement', async () => {
    const agent = await loginAs(alice);

    const res = await send(agent, { to: 'bob@lightshare.test, inconnu@lightshare.test' });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/inbox');
    const emails = await Email.find().lean();
    expect(emails).toHaveLength(1);
    expect(ids(emails[0].to)).toEqual([bob.id]);
    const inbox = await agent.get('/inbox');
    expect(flash(inbox.text, 'success')).toBe('Email envoyé.');
    expect(flash(inbox.text, 'warning')).toBe('Adresses ignorées (inconnues dans LightShare) : inconnu@lightshare.test');
  });

  test.each(['alice', 'alice@', '@lightshare.test', 'alice lightshare.test', 'alice@lightshare'])(
    'AC2.12 — adresse mal formée « %s » : 400, « Adresse invalide », rien d\'enregistré',
    async (address) => {
      const res = await send(await loginAs(alice), { to: address });

      await expectRejected(res, `Adresse invalide : ${address}`);
    }
  );

  test('AC2.12 — une adresse mal formée parmi des valides : tout l\'envoi est refusé', async () => {
    const res = await send(await loginAs(alice), { to: 'bob@lightshare.test, chloe' });

    await expectRejected(res, 'Adresse invalide : chloe');
  });

  test('AC2.13 — adresse en majuscules seule : comparée telle quelle, refusée comme inconnue', async () => {
    const res = await send(await loginAs(alice), { to: 'BOB@lightshare.test' });

    await expectRejected(res, 'Destinataire inconnu dans LightShare : BOB@lightshare.test');
  });

  test('AC2.13 — adresse en majuscules parmi d\'autres : ignorée avec avertissement', async () => {
    const agent = await loginAs(alice);

    await send(agent, { to: 'chloe@lightshare.test, BOB@lightshare.test' });

    const email = await Email.findOne().lean();
    expect(ids(email.to)).toEqual([chloe.id]);
    expect(flash((await agent.get('/inbox')).text, 'warning')).toContain('BOB@lightshare.test');
  });

  test.each([['vide', ''], ['virgules et espaces', ' , ,  ']])(
    'AC2.14 — champ destinataires %s : 400, « Veuillez indiquer au moins un destinataire. »',
    async (_label, to) => {
      const res = await send(await loginAs(alice), { to });

      await expectRejected(res, 'Veuillez indiquer au moins un destinataire.');
    }
  );

  test.each([['vide', ''], ['avec des espaces', '   ']])(
    'AC2.15 — objet %s : envoi accepté, objet vide, affiché « (sans objet) »',
    async (_label, subject) => {
      const res = await send(await loginAs(alice), { to: 'bob@lightshare.test', subject, body: 'Texte' });

      expect(res.status).toBe(302);
      const email = await Email.findOne().lean();
      expect(email.subject).toBe('');
      const bobAgent = await loginAs(bob);
      expect((await bobAgent.get('/inbox')).text).toContain('(sans objet)');
      expect((await bobAgent.get(`/emails/${email._id}`)).text).toContain('(sans objet)');
    }
  );

  test.each([['vide', ''], ['espaces et retours à la ligne', '  \n\t\n ']])(
    'AC2.16 — corps %s : 400, « Veuillez saisir un message. », rien d\'enregistré',
    async (_label, body) => {
      const res = await send(await loginAs(alice), { to: 'bob@lightshare.test', body });

      await expectRejected(res, 'Veuillez saisir un message.');
    }
  );

  test('AC2.17 — from, sentAt et readBy envoyés dans la requête sont ignorés', async () => {
    const agent = await loginAs(alice);

    await send(agent, {
      to: 'bob@lightshare.test',
      from: bob.id,
      sentAt: '2000-01-01T00:00:00.000Z',
      readBy: bob.id,
    });

    const email = await Email.findOne().lean();
    expect(String(email.from)).toBe(alice.id);
    expect(email.sentAt.getFullYear()).toBeGreaterThan(2000);
    expect(email.readBy).toEqual([]);
  });

  test('AC2.18 — pas de limite propre : un corps de 50 000 caractères est accepté', async () => {
    const body = 'a'.repeat(50000);

    const res = await send(await loginAs(alice), { to: 'bob@lightshare.test', body });

    expect(res.status).toBe(302);
    expect((await Email.findOne().lean()).body).toHaveLength(50000);
  });

  test('AC2.18 — au-delà de la limite Express (100 ko) : 413, rien d\'enregistré', async () => {
    const res = await send(await loginAs(alice), { to: 'bob@lightshare.test', body: 'a'.repeat(150000) });

    expect(res.status).toBe(413);
    expect(await Email.countDocuments()).toBe(0);
  });
});

// Email plus ancien, pour vérifier que le nouvel envoi passe en tête de liste.
function createOlderEmailFor(user) {
  return Email.create({
    from: chloe._id,
    to: [user._id],
    subject: 'Ancien',
    body: '…',
    sentAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  });
}
