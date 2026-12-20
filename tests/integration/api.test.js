if (!/^(testdb|.+_test)$/.test(process.env.DB_NAME || '')) {
  throw new Error('Для интеграционных тестов задайте DB_NAME=testdb или имя с суффиксом _test');
}

const request = require('supertest');
const app = require('../../src/app');
const { pool, init } = require('../../src/db');

beforeAll(async () => {
  await init();
  await pool.query('TRUNCATE photo_orders RESTART IDENTITY');
});

afterAll(async () => {
  await pool.end();
});

test('GET /health — база доступна', async () => {
  const response = await request(app).get('/health');
  expect(response.status).toBe(200);
  expect(response.body.db).toBe('up');
});

test('POST создаёт обычный фотозаказ со сроком 24 часа', async () => {
  const response = await request(app).post('/api/photo-orders').send({
    client: 'Магомедова Эльвира', item: 'Фото на паспорт', prints: 4, urgency: 'standard',
  });
  expect(response.status).toBe(201);
  expect(response.body.ready_hours).toBe(24);
});

test('POST создаёт срочный заказ со сроком 2 часа', async () => {
  const response = await request(app).post('/api/photo-orders').send({
    client: 'Алиев Амир', item: 'Фото 10x15', prints: 40, urgency: 'urgent',
  });
  expect(response.status).toBe(201);
  expect(response.body.ready_hours).toBe(2);
});

test('GET возвращает созданные записи из PostgreSQL', async () => {
  const response = await request(app).get('/api/photo-orders');
  expect(response.status).toBe(200);
  expect(response.body).toHaveLength(2);
});

test('POST сохраняет экспресс-заказ со сроком 1 час', async () => {
  const response = await request(app).post('/api/photo-orders').send({
    client: 'Анна', item: 'Фото 10x15', prints: 3, urgency: 'express',
  });
  expect(response.status).toBe(201);
  expect(response.body.ready_hours).toBe(1);

  const saved = await request(app).get(`/api/photo-orders/${response.body.id}`);
  expect(saved.body).toMatchObject({ urgency: 'express', ready_hours: 1 });
});

test('POST с ошибками в данных возвращает 400', async () => {
  const response = await request(app).post('/api/photo-orders').send({});
  expect(response.status).toBe(400);
  expect(response.body.errors).toHaveLength(4);
});

test('GET с нечисловым id возвращает 400, отсутствующая запись — 404', async () => {
  expect((await request(app).get('/api/photo-orders/nope')).status).toBe(400);
  expect((await request(app).get('/api/photo-orders/99999')).status).toBe(404);
});

test('DELETE удаляет запись и возвращает 204', async () => {
  const { rows } = await pool.query('INSERT INTO photo_orders (client, item, prints, urgency, ready_hours) VALUES ($1, $2, $3, $4, $5) RETURNING id', ['Тест', 'Фото', 1, 'urgent', 2]);
  expect((await request(app).delete(`/api/photo-orders/${rows[0].id}`)).status).toBe(204);
});

test('GET /metrics содержит счётчик запросов и бизнес-метрику', async () => {
  const response = await request(app).get('/metrics');
  expect(response.status).toBe(200);
  expect(response.text).toContain('http_requests_total');
  expect(response.text).toContain('photo_orders_created_total');
});
