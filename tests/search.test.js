/**
 * Sprint 4 — page GET /search?module=CODE (intégration).
 */
const Email = require('../src/models/Email');
const Module = require('../src/models/Module');
const { detectTags } = require('../src/services/tags');
const { useTestDatabase, createUser, loginAs } = require('./helpers');

useTestDatabase();

let claire;
let alice;

beforeEach(async () => {
  claire = await createUser({ name: 'Claire Martin', email: 'claire@lightshare.test', role: 'enseignant' });
  alice = await createUser({ name: 'Alice Test', email: 'alice@lightshare.test' });
  await Module.create([
    { code: 'INF201', name: 'Programmation web', teachers: [claire._id] },
    { code: 'INF305', name: 'Bases de données', teachers: [claire._id] },
  ]);
});

function mail(subject, sentAt) {
  const body = 'Bonjour.';
  return Email.create({ from: claire._id, to: [alice._id], subject, body, sentAt, ...detectTags({ subject, body }) });
}

describe('Sprint 4 — GET /search', () => {
  test('succès : liste déroulante, enseignants et emails du module avec expéditeur, sujet, date et badge Important', async () => {
    const exam = await mail('INF201 : partiel', new Date(Date.now() - 1000));
    const plain = await mail('Programmation web : supports', new Date(Date.now() - 2000));
    const other = await mail('INF305 : corrigé', new Date(Date.now() - 3000));

    const res = await (await loginAs(alice)).get('/search?module=INF201');

    expect(res.status).toBe(200);
    // Liste déroulante des modules, module recherché sélectionné.
    expect(res.text).toMatch(/<select[^>]*name="module"/);
    expect(res.text).toMatch(/<option value="INF201" selected>/);
    expect(res.text).toMatch(/<option value="INF305" >/);
    // Enseignant du module.
    expect(res.text).toContain('claire@lightshare.test');
    // Résultats : les deux emails de INF201, du plus récent au plus ancien ; pas celui de INF305.
    const ids = [...res.text.matchAll(/data-email-id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual([exam.id, plain.id]);
    expect(ids).not.toContain(other.id);
    // Expéditeur, sujet, date.
    expect(res.text).toContain('Claire Martin');
    expect(res.text).toContain('INF201 : partiel');
    expect(res.text).toMatch(/<time[^>]*datetime="\d{4}-\d{2}-\d{2}T/);
    // Badge Important uniquement sur l'email tagué (« partiel » -> Examen).
    expect(res.text).toMatch(new RegExp(`data-email-id="${exam.id}" data-important="true"`));
    expect(res.text).toMatch(new RegExp(`data-email-id="${plain.id}" data-important="false"`));
    expect(res.text.match(/data-badge="important"/g)).toHaveLength(1);
  });

  test('module inconnu : 404 et « Module introuvable », aucun résultat', async () => {
    await mail('INF201 : partiel', new Date());

    const res = await (await loginAs(alice)).get('/search?module=XYZ999');

    expect(res.status).toBe(404);
    expect(res.text).toContain('Module introuvable.');
    expect(res.text).not.toContain('data-email-id=');
    expect(res.text).toMatch(/<select[^>]*name="module"/);
  });
});
