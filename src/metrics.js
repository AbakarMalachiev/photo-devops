const client = require('prom-client');
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Всего HTTP-запросов',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Время ответа приложения в секундах',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.3, 1, 3],
  registers: [register],
});

const photoOrdersCreated = new client.Counter({
  name: 'photo_orders_created_total',
  help: 'Создано записей фотозаказа',
  labelNames: ['urgency'],
  registers: [register],
});

module.exports = { register, httpRequests, httpDuration, photoOrdersCreated };
