# КадрМастер — фотосалон

Итоговая работа по дисциплине «DevOps». Сервис принимает фотозаказы, сохраняет их в PostgreSQL и рассчитывает срок готовности: обычный — 24 часа, срочный — 2 часа, экспресс — 1 час.

**Автор:** Малачиев Абакар Газиевич  
**Группа:** 3Р1.24  
**Специальность:** 09.02.07 «Информационные системы и программирование»  
**Курс:** 3, дисциплина «DevOps»

## Репозиторий и доказательства

- GitHub: [AbakarMalachiev/photo-devops](https://github.com/AbakarMalachiev/photo-devops)
- GHCR: [пакет photo-devops](https://github.com/AbakarMalachiev?tab=packages)
- Docker Hub: `https://hub.docker.com/r/<DOCKERHUB_USER>/photo-api`
- Pull Requests и запуски Actions: ссылки будут добавлены после публикации этапов.
- Git-тег релиза: `v1.0.0`.

## Быстрый запуск

Нужны Node.js 20, npm и Docker Compose.

```bash
cp .env.example .env
# задайте уникальные DB_PASSWORD и GRAFANA_PASSWORD
chmod 600 .env
npm ci
docker compose up -d --build
./scripts/check.sh
```

Сервисы:

| Сервис | Адрес |
| --- | --- |
| API | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001, логин `admin`, пароль из `.env` |
| PostgreSQL | порт 5432 внутри Compose-сети |

Compose запускает пять контейнеров: приложение, PostgreSQL, Prometheus, node-exporter и Grafana. Таблица `photo_orders` создаётся приложением при старте. Данные PostgreSQL сохраняются в named volume `postgres_data`.

## API

- `GET /` — название проекта.
- `GET /health` — статус приложения и PostgreSQL.
- `GET /metrics` — системные и пользовательские метрики Prometheus.
- `GET /api/photo-orders` — список фотозаказов.
- `GET /api/photo-orders/:id` — фотозаказ по числовому идентификатору.
- `POST /api/photo-orders` — создание записи. Тело: `{ "client": "Анна", "item": "Фото 10x15", "prints": 4, "urgency": "standard" }`.
- `DELETE /api/photo-orders/:id` — удаление записи.

Поля POST: `client` и `item` — строки от 2 символов; `prints` — целое число больше 0; `urgency` — `standard`, `urgent` или `express`. При успехе API возвращает вычисленное поле `ready_hours`. Ошибки проверки данных возвращаются со статусом 400.

## Тесты и линтер

```bash
npm run lint
npm test
```

Интеграционным тестам нужна отдельная PostgreSQL на порту 55432. Пример тестовой базы:

```bash
docker run -d --name photo-devops-test-db \
  -e POSTGRES_DB=testdb -e POSTGRES_USER=testuser -e POSTGRES_PASSWORD=testpassword \
  -p 55432:5432 postgres:16-alpine
DB_HOST=localhost DB_PORT=55432 DB_NAME=testdb DB_USER=testuser DB_PASSWORD=testpassword npm run test:integration
```

## Мониторинг

Prometheus собирает метрики приложения, node-exporter и самого Prometheus каждые 15 секунд. Основные метрики: `http_requests_total`, `http_request_duration_seconds` и `photo_orders_created_total{urgency=...}`. Алерт `AppDown` срабатывает после минуты недоступности приложения. Источник данных и дашборд Grafana подключаются через provisioning из `monitoring/`.

## Git-flow и CI/CD

- `main` хранит опубликованные версии; `develop` — интеграционная ветка.
- Изменения проходят через `feature/*` и Pull Request в `develop`; релиз готовится в `release/1.0.0`.
- GitHub Actions запускает `lint`, затем unit- и интеграционные тесты с PostgreSQL 16.
- Только `push` в `main` после зелёных тестов собирает и публикует образ в GHCR с тегами `sha-<полный-хеш>` и `latest`.
- Ветка `develop` содержит историю красного теста нового требования и исправленного зелёного запуска.

## Ansible-развёртывание

Секреты хранятся в зашифрованном Ansible Vault `ansible/secrets.yml`; локальный файл `ansible/.vault_pass` и `.env` не добавляются в Git.

```bash
cd ansible
ansible-playbook -i inventory.ini deploy.yml --ask-vault-pass
```

Плейбук копирует compose и конфигурацию мониторинга в `/opt/photo`, рендерит `.env` с режимом `0600`, получает образ из GHCR и запускает стек. Для macOS проверьте, что Docker Desktop разрешает bind-mount каталога `/opt`.

## Структура репозитория

- `src/` — Express API, бизнес-правило, PostgreSQL, логи и метрики.
- `tests/unit/`, `tests/integration/` — Jest-тесты правила и API с PostgreSQL.
- `monitoring/` — Prometheus, алерты, Grafana provisioning и dashboard JSON.
- `ansible/`, `deploy/` — локальное развёртывание из GHCR и шаблон переменных.
- `scripts/check.sh` — самопроверка сервиса, мониторинга и ответа API.
- `docs/architecture.md` — схема стенда и путь изменения.
- `portfolio/` — паспорт проекта, презентация и отчёт со скриншотами этапов.

## Портфолио

- Паспорт проекта: `portfolio/Pasport_proekta_Malachiev.pdf`
- Презентация: `portfolio/Prezentatsiya_Malachiev.pdf`
- Отчёт со скриншотами: `portfolio/Otchet_Malachiev.pdf`
