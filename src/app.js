const express = require('express');
const { pool } = require('./db');
const { calcReadyHours, validate } = require('./rules');
const { log } = require('./log');
const metrics = require('./metrics');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));

app.use((req, res, next) => {
  const end = metrics.httpDuration.startTimer();
  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: req.route ? `${req.baseUrl}${req.route.path}` : req.path,
      status: String(res.statusCode),
    };
    metrics.httpRequests.inc(labels);
    end(labels);
  });
  next();
});

app.get('/', (req, res) => res.type('text/plain').send('КадрМастер — DevOps Final Project'));

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok', db: 'up' });
  } catch (error) {
    log('error', 'health check failed', { error: error.message });
    return res.status(503).json({ status: 'error', db: 'down' });
  }
});

app.get('/metrics', async (req, res, next) => {
  try {
    res.set('Content-Type', metrics.register.contentType);
    return res.end(await metrics.register.metrics());
  } catch (error) {
    return next(error);
  }
});

app.get('/api/photo-orders', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM photo_orders ORDER BY id');
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/photo-orders/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'id должен быть числом' });
  try {
    const { rows } = await pool.query('SELECT * FROM photo_orders WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Запись не найдена' });
    return res.json(rows[0]);
  } catch (error) {
    return next(error);
  }
});

app.post('/api/photo-orders', async (req, res, next) => {
  const body = req.body || {};
  const errors = validate(body);
  if (errors.length > 0) return res.status(400).json({ errors });
  const readyHours = calcReadyHours(body.urgency);
  try {
    const { rows } = await pool.query(
      `INSERT INTO photo_orders (client, item, prints, urgency, ready_hours)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [body.client.trim(), body.item.trim(), body.prints, body.urgency, readyHours],
    );
    metrics.photoOrdersCreated.inc({ urgency: body.urgency });
    log('info', 'фотозаказ создан', { id: rows[0].id, urgency: body.urgency });
    return res.status(201).json(rows[0]);
  } catch (error) {
    return next(error);
  }
});

app.delete('/api/photo-orders/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'id должен быть числом' });
  try {
    const result = await pool.query('DELETE FROM photo_orders WHERE id = $1', [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Запись не найдена' });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  log('error', 'request failed', { error: error.message });
  return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

module.exports = app;
