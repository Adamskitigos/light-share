const request = require('supertest');
const app = require('../src/app');

describe('GET /health', () => {
  test('répond 200 avec { status: "ok" }', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
