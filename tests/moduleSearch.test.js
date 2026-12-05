/**
 * Sprint 4 — emails d'un module : findEmailsByModule(moduleCode, userId).
 * Critères AC4.1 à AC4.13 et décisions D4.1 à D4.5 : voir docs/exigences.md.
 *
 * Contrat (src/services/moduleSearch.js) : promesse de
 * - null si aucun module n'a ce code ;
 * - sinon { module: { code, name }, teachers: [{ id, name, email }], emails: [...] },
 *   emails = emails reçus par userId, du plus récent au plus ancien.
 *
 * AC4.1, AC4.3 (page) et AC4.12 portent sur les routes HTTP : ils sont testés avec Supertest.
 */
const request = require('supertest');
const Email = require('../src/models/Email');
const Module = require('../src/models/Module');
const { findEmailsByModule } = require('../src/services/moduleSearch');
const { app, useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

const HOUR = 60 * 60 * 1000;

let claire; // enseigne M1 et M2
let hugo; // enseigne seulement M3
let a;
let b;
let c;

// Données de test communes de docs/exigences.md (Sprint 4).
beforeEach(async () => {
  claire = await createUser({ name: 'Claire Martin', email: 'claire@lightshare.test', role: 'enseignant' });
  hugo = await createUser({ name: 'Hugo Bernard', email: 'hugo@lightshare.test', role: 'enseignant' });
  a = await createUser({ name: 'Étudiant A', email: 'a@lightshare.test' });
  b = await createUser({ name: 'Étudiant B', email: 'b@lightshare.test' });
  c = await createUser({ name: 'Étudiant C', email: 'c@lightshare.test' });

  await Module.create([
    { code: 'INF201', name: 'Programmation web', teachers: [claire._id] },
    { code: 'INF305', name: 'Bases de données', teachers: [claire._id] },
    { code: 'MAT101', name: 'Analyse', teachers: [hugo._id] },
    { code: 'PRJ400', name: 'Projet tutoré', teachers: [] },
  ]);
});

let hoursAgo = 0;
// Chaque email créé est plus ancien que le précédent, pour un ordre déterministe.
function mail(from, to, subject, body = 'Bonjour.') {
  hoursAgo += 1;
  return Email.create({ from: from._id, to: to.map((u) => u._id), subject, body, sentAt: new Date(Date.now() - hoursAgo * HOUR) });
}

async function emailIds(code, user) {
  const result = await findEmailsByModule(code, user._id);
  return result.emails.map((e) => String(e._id));
}

describe('Sprint 4 — liste et page d\'un module', () => {
  test('AC4.1 — GET /modules liste les modules (code, intitulé, enseignants) avec un lien vers chacun', async () => {
    const agent = await loginAs(a);

    const res = await agent.get('/modules');
    const inbox = await agent.get('/inbox');

    expect(res.status).toBe(200);
    for (const [code, name] of [['INF201', 'Programmation web'], ['INF305', 'Bases de données'], ['MAT101', 'Analyse'], ['PRJ400', 'Projet tutoré']]) {
      expect(res.text).toContain(`href="/modules/${code}"`);
      expect(res.text).toContain(name);
    }
    expect(res.text).toContain('Claire Martin');
    expect(res.text).toContain('Hugo Bernard');
    expect(inbox.text).toContain('href="/modules"');
  });

  test('AC4.2 — le module et ses enseignants (nom et adresse) sont renvoyés', async () => {
    const result = await findEmailsByModule('INF201', a._id);

    expect(result.module).toEqual({ code: 'INF201', name: 'Programmation web' });
    expect(result.teachers).toEqual([{ id: claire.id, name: 'Claire Martin', email: 'claire@lightshare.test' }]);
  });

  test('AC4.2 — les emails sont triés du plus récent au plus ancien', async () => {
    const recent = await mail(claire, [a], 'INF201 : récent');
    const old = await mail(claire, [a], 'INF201 : ancien');

    expect(await emailIds('INF201', a)).toEqual([recent.id, old.id]);
  });

  test('AC4.3 — module inconnu : null', async () => {
    expect(await findEmailsByModule('XYZ999', a._id)).toBeNull();
  });

  test('AC4.3 — module inconnu : la page répond 404 « Module introuvable. »', async () => {
    const res = await (await loginAs(a)).get('/modules/XYZ999');

    expect(res.status).toBe(404);
    expect(res.text).toContain('Module introuvable.');
  });

  test('AC4.4 — module sans enseignant : aucun enseignant, aucun email, même si un email le cite', async () => {
    await mail(claire, [a], 'PRJ400 : Projet tutoré');

    const result = await findEmailsByModule('PRJ400', a._id);

    expect(result.teachers).toEqual([]);
    expect(result.emails).toEqual([]);
  });
});

describe('Sprint 4 — quels emails apparaissent (D4.1)', () => {
  test('AC4.5 — enseignant d\'un seul module : tous ses emails, même sans citation', async () => {
    const e5 = await mail(hugo, [a], 'Rappel', 'À jeudi.');

    expect(await emailIds('MAT101', a)).toEqual([e5.id]);
  });

  test('AC4.6 — enseignant de deux modules : seuls les emails qui citent le module', async () => {
    const e1 = await mail(claire, [a], 'Programmation web : supports en ligne');
    const e2 = await mail(claire, [a], 'INF305 : corrigé disponible');
    const e3 = await mail(claire, [a], 'Horaires de permanence');

    const m1 = await emailIds('INF201', a);
    const m2 = await emailIds('INF305', a);

    expect(m1).toEqual([e1.id]);
    expect(m2).toEqual([e2.id]);
    expect([...m1, ...m2]).not.toContain(e3.id);
  });

  test('AC4.7 — citation insensible aux majuscules et aux accents, en mot entier', async () => {
    const lower = await mail(claire, [a], 'inf305 : rappel');
    const upperNoAccent = await mail(claire, [a], 'BASES DE DONNEES : TP');
    const notWhole = await mail(claire, [a], 'Exercices INF3050');

    const ids = await emailIds('INF305', a);

    expect(ids).toEqual([lower.id, upperNoAccent.id]);
    expect(ids).not.toContain(notWhole.id);
  });

  test('AC4.8 — un email qui cite les deux modules apparaît dans les deux', async () => {
    const e4 = await mail(claire, [a], 'Programmation web et INF305');

    expect(await emailIds('INF201', a)).toEqual([e4.id]);
    expect(await emailIds('INF305', a)).toEqual([e4.id]);
  });

  test('AC4.9 — l\'expéditeur doit enseigner le module : un étudiant qui cite INF201 n\'apparaît pas', async () => {
    await mail(b, [a], 'Question sur INF201');

    expect(await emailIds('INF201', a)).toEqual([]);
  });
});

describe('Sprint 4 — isolation et accès', () => {
  test('AC4.10 — l\'utilisateur ne voit que les emails dont il est destinataire', async () => {
    const e1 = await mail(claire, [a], 'Programmation web : supports en ligne');
    const forC = await mail(claire, [c], 'Programmation web : pour C');
    const sentByA = await mail(a, [claire], 'Question sur INF201');

    const forA = await emailIds('INF201', a);

    expect(forA).toEqual([e1.id]);
    expect(forA).not.toContain(forC.id);
    expect(forA).not.toContain(sentByA.id);
    expect(await emailIds('INF201', c)).toEqual([forC.id]);
  });

  test('AC4.11 — aucun email pour le module : enseignants renvoyés, liste vide', async () => {
    await mail(claire, [a], 'INF201 : pour A seulement');

    const result = await findEmailsByModule('INF201', c._id);

    expect(result.teachers.map((t) => t.name)).toEqual(['Claire Martin']);
    expect(result.emails).toEqual([]);
  });

  test.each(['/modules', '/modules/INF201'])('AC4.12 — %s sans être connecté : redirection vers /login', async (path) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('AC4.13 — un enseignant qui reçoit un second module : ses emails sans citation disparaissent', async () => {
    const e5 = await mail(hugo, [a], 'Rappel', 'À jeudi.');
    expect(await emailIds('MAT101', a)).toEqual([e5.id]);

    await Module.updateOne({ code: 'INF201' }, { $push: { teachers: hugo._id } });

    expect(await emailIds('MAT101', a)).toEqual([]);
  });
});
