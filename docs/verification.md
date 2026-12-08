# Проверка стенда «КадрМастер»

Перед проверкой выполните `docker compose up -d --build` и дождитесь `healthy` у контейнеров `app` и `db`.

## API и бизнес-правило

```bash
curl -i http://localhost:3000/
curl -i http://localhost:3000/health
curl -i -X POST http://localhost:3000/api/photo-orders \
  -H 'Content-Type: application/json' \
  -d '{"client":"Анна","item":"Фото на паспорт","prints":4,"urgency":"standard"}'
curl -i -X POST http://localhost:3000/api/photo-orders \
  -H 'Content-Type: application/json' \
  -d '{"client":"Амир","item":"Фото 10x15","prints":40,"urgency":"urgent"}'
curl -i -X POST http://localhost:3000/api/photo-orders \
  -H 'Content-Type: application/json' -d '{}'
curl -s http://localhost:3000/api/photo-orders
```

Ожидается: `GET /` возвращает имя сервиса, `/health` — `{"status":"ok","db":"up"}`; для `standard` поле `ready_hours` равно 24, для `urgent` — 2; невалидный запрос получает 400 со списком ошибок.

## Метрики и Grafana

```bash
curl -s http://localhost:3000/metrics | grep -E 'http_requests_total|photo_orders_created_total'
curl -s http://localhost:9090/api/v1/targets
```

В Targets должны быть `app`, `node` и `prometheus` со статусом `UP`. Откройте http://localhost:3001, затем Dashboards → DevOps → «КадрМастер — сервис фотозаказов». После нескольких запросов график запросов должен получить данные.

Для проверки `AppDown` остановите приложение и дождитесь 1 минуты:

```bash
docker compose stop app
curl -s http://localhost:9090/api/v1/alerts
```

В Alerting должен появиться `AppDown` со статусом `firing`. Восстановите сервис командой `docker compose start app`.

## Сохранение данных

Запомните идентификатор тестового заказа, выполните `docker compose down`, затем `docker compose up -d` и снова запросите список. Запись должна остаться в named volume `postgres_data`.
