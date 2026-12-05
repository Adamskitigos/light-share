/**
 * Sprint 3 — intégration des tags : calcul à l'envoi, badges, page /important,
 * choix d'importance d'un destinataire (POST /emails/:id/importance).
 *
 * Contrats de vue : badges data-tag="<tag>", lignes de liste data-important="true|false",
 * page de lecture id="email-importance" data-important / data-source.
 */
const request = require('supertest');
const Email = require('../src/models/Email');
const { detectTags } = require('../src/services/tags');
const { app, useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

let prof;
let alice;
let bob;

beforeEach(async () => {
  prof = await createUser({ name: 'Prof Test', email: 'prof@lightshare.test', role: 'enseignant' });
  alice = await createUser({ name: 'Alice Test', email: 'alice@lightshare.test' });
  bob = await createUser({ name: 'Bob Test', email: 'bob@lightshare.test' });
});

// Crée un email comme le ferait l'application : tags calculés avant l'enregistrement.
function createEmail({ subject, body = 'Bonjour.', to = [alice._id], from = prof._id }) {
  return Email.create({ from, to, subject, body, ...detectTags({ subject, body }) });
}

function listedIds(html) {
  return [...html.matchAll(/data-email-id="([^"]+)"/g)].map((m) => m[1]);
}

function setImportance(agent, email, importance) {
  return agent.post(`/emails/${email.id}/importance`).type('form').send({ importance });
}

async function importantIdsFor(user, query = '') {
  const res = await (await loginAs(user)).get(`/important${query}`);
  return listedIds(res.text);
}

describe('Sprint 3 — tags calculés à l\'envoi', () => {
  test('POST /emails/send enregistre tags et isImportant', async () => {
    await (await loginAs(alice)).post('/emails/send').type('form')
      .send({ to: 'bob@lightshare.test', subject: 'Partiel et date limite', body: 'Bonjour.' });

    const email = await Email.findOne().lean();
    expect(email.tags).toEqual(['Échéance', 'Examen']);
    expect(email.isImportant).toBe(true);
  });

  test('POST /emails/send sans mot-clé : tags vides, non important', async () => {
    await (await loginAs(alice)).post('/emails/send').type('form')
      .send({ to: 'bob@lightshare.test', subject: 'Pause café', body: 'Ça vous dit ?' });

    const email = await Email.findOne().lean();
    expect(email.tags).toEqual([]);
    expect(email.isImportant).toBe(false);
  });
});

describe('Sprint 3 — badges', () => {
  test('les tags s\'affichent en badges dans /inbox et sur la page de lecture', async () => {
    const email = await createEmail({ subject: 'Partiel et date limite' });
    const agent = await loginAs(alice);

    const inbox = await agent.get('/inbox');
    const page = await agent.get(`/emails/${email.id}`);

    for (const html of [inbox.text, page.text]) {
      expect(html).toContain('data-tag="Examen"');
      expect(html).toContain('data-tag="Échéance"');
      expect(html).not.toContain('data-tag="Cours"');
    }
  });
});

describe('Sprint 3 — GET /important', () => {
  test('un email sans tag n\'apparaît pas dans /important', async () => {
    const tagged = await createEmail({ subject: 'Convocation' });
    const untagged = await createEmail({ subject: 'Accord pour la réunion', body: "Je suis d'accord." });

    const ids = await importantIdsFor(alice);

    expect(ids).toEqual([tagged.id]);
    expect(ids).not.toContain(untagged.id);
  });

  test('aucun email important : message à la place de la liste', async () => {
    await createEmail({ subject: 'Pause café' });

    const res = await (await loginAs(alice)).get('/important');

    expect(res.status).toBe(200);
    expect(listedIds(res.text)).toEqual([]);
    expect(res.text).toContain('id="important-empty"');
  });

  test('filtre ?tag= : seuls les emails portant ce tag', async () => {
    const exam = await createEmail({ subject: 'Partiel de réseau' });
    const course = await createEmail({ subject: 'Changement de salle' });
    const both = await createEmail({ subject: 'Partiel et date limite' });

    expect(await importantIdsFor(alice, '?tag=Examen')).toEqual(expect.arrayContaining([exam.id, both.id]));
    expect(await importantIdsFor(alice, '?tag=Examen')).toHaveLength(2);
    expect(await importantIdsFor(alice, '?tag=Cours')).toEqual([course.id]);
    expect(await importantIdsFor(alice, `?tag=${encodeURIComponent('Échéance')}`)).toEqual([both.id]);
  });

  test('tag inconnu : 400 et aucun email', async () => {
    await createEmail({ subject: 'Convocation' });

    const res = await (await loginAs(alice)).get('/important?tag=Inconnu');

    expect(res.status).toBe(400);
    expect(listedIds(res.text)).toEqual([]);
    expect(res.text).toContain('Tag inconnu : Inconnu');
  });

  test('isolation : les emails importants des autres n\'apparaissent pas', async () => {
    const forBob = await createEmail({ subject: 'Convocation', to: [bob._id] });

    expect(await importantIdsFor(alice)).toEqual([]);
    expect(await importantIdsFor(bob)).toEqual([forBob.id]);
  });

  test('sans être connecté : redirection vers /login', async () => {
    const res = await request(app).get('/important');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });
});

describe('Sprint 3 — POST /emails/:id/importance', () => {
  test('forcer « important » un email sans tag : il apparaît dans /important du seul destinataire qui l\'a choisi', async () => {
    const email = await createEmail({ subject: 'Pause café', to: [alice._id, bob._id] });

    const res = await setImportance(await loginAs(alice), email, 'important');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`/emails/${email.id}`);
    expect(await importantIdsFor(alice)).toEqual([email.id]);
    expect(await importantIdsFor(bob)).toEqual([]);
  });

  test('forcer « non important » un email tagué : le choix l\'emporte sur les tags', async () => {
    const email = await createEmail({ subject: 'Convocation' });
    const agent = await loginAs(alice);

    await setImportance(agent, email, 'normal');

    expect(await importantIdsFor(alice)).toEqual([]);
    const page = await agent.get(`/emails/${email.id}`);
    expect(page.text).toMatch(/id="email-importance" data-important="false" data-source="user"/);
    expect(page.text).toContain('data-tag="Examen"'); // les tags restent affichés
  });

  test('« auto » : retour à l\'importance d\'après les tags, un seul choix stocké par utilisateur', async () => {
    const email = await createEmail({ subject: 'Convocation' });
    const agent = await loginAs(alice);

    await setImportance(agent, email, 'normal');
    await setImportance(agent, email, 'important');
    expect((await Email.findById(email._id).lean()).importanceOverrides).toHaveLength(1);

    await setImportance(agent, email, 'auto');

    expect((await Email.findById(email._id).lean()).importanceOverrides).toEqual([]);
    expect(await importantIdsFor(alice)).toEqual([email.id]);
  });

  test.each([
    ['l\'expéditeur non destinataire', () => prof],
    ['un tiers', () => bob],
  ])('%s ne peut pas choisir : 404, rien n\'est modifié', async (_label, who) => {
    const email = await createEmail({ subject: 'Pause café' });

    const res = await setImportance(await loginAs(who()), email, 'important');

    expect(res.status).toBe(404);
    expect((await Email.findById(email._id).lean()).importanceOverrides).toEqual([]);
  });

  test('valeur inconnue : 400, rien n\'est modifié', async () => {
    const email = await createEmail({ subject: 'Pause café' });

    const res = await setImportance(await loginAs(alice), email, 'urgent');

    expect(res.status).toBe(400);
    expect((await Email.findById(email._id).lean()).importanceOverrides).toEqual([]);
  });

  test('sans être connecté : redirection vers /login, rien n\'est modifié', async () => {
    const email = await createEmail({ subject: 'Pause café' });

    const res = await request(app).post(`/emails/${email.id}/importance`).type('form').send({ importance: 'important' });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
    expect((await Email.findById(email._id).lean()).importanceOverrides).toEqual([]);
  });
});
