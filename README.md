# КадрМастер — фотосалон

Итоговая работа по дисциплине «DevOps». Сервис принимает фотозаказы, сохраняет их в PostgreSQL и рассчитывает срок готовности: обычный — 24 часа, срочный — 2 часа, экспресс — 1 час.

**Автор:** Малачиев Абакар Газиевич  
**Группа:** 3Р1.24  
**Специальность:** 09.02.07 «Информационные системы и программирование»  
**Курс:** 3, дисциплина «DevOps»

## Репозиторий и доказательства

- GitHub: [AbakarMalachiev/photo-devops](https://github.com/AbakarMalachiev/photo-devops)
- GHCR: [пакет photo-devops](https://github.com/AbakarMalachiev/photo-devops/pkgs/container/photo-devops). Образ `ghcr.io/abakarmalachiev/photo-devops:latest`.
- Docker Hub: [aba05/photo-api](https://hub.docker.com/r/aba05/photo-api/tags), теги `1.0` и `latest`.
- [PR конвейера](https://github.com/AbakarMalachiev/photo-devops/pull/9) и [его проверки](https://github.com/AbakarMalachiev/photo-devops/actions/runs/50667440618).
- [PR экспресс-заказов](https://github.com/AbakarMalachiev/photo-devops/pull/10) · [красный Actions](https://github.com/AbakarMalachiev/photo-devops/actions/runs/50667648268) · [зелёный Actions](https://github.com/AbakarMalachiev/photo-devops/actions/runs/50667889649).
- [Тег v1.0.0](https://github.com/AbakarMalachiev/photo-devops/releases/tag/v1.0.0).

## Быстрый запуск

Для стека нужны Docker и Docker Compose. Для локальных тестов нужны Node.js 20 и npm.

```bash
cp .env.example .env
# задайте уникальные DB_PASSWORD и GRAFANA_PASSWORD
chmod 600 .env
docker compose up -d --build --wait
# После первого сбора метрик Prometheus (интервал 15 секунд)
./scripts/check.sh
```

Сервисы:

| Сервис | Адрес |
| --- | --- |
| API | http://127.0.0.1:3000 |
| Prometheus | http://127.0.0.1:9090 |
| Grafana | http://127.0.0.1:3001, логин `admin`, пароль из `.env` |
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
npm ci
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

Prometheus собирает метрики приложения, node-exporter и самого Prometheus каждые 15 секунд. Основные метрики: `http_requests_total`, `http_request_duration_seconds` и `photo_orders_created_total{urgency=...}`. Алерт `AppDown` переходит в `firing` после минуты с первого обнаружения сбоя правилом Prometheus, не с момента запуска команды остановки. Источник данных и дашборд Grafana подключаются через provisioning из `monitoring/`.

## Git-flow и CI/CD

- `main` хранит опубликованные версии; `develop` — интеграционная ветка.
- Изменения проходят через `feature/*` и Pull Request в `develop`; релиз готовится в `release/1.0.0`.
- GitHub Actions запускает `lint`, затем unit- и интеграционные тесты с PostgreSQL 16.
- Только `push` в `main` после зелёных тестов собирает и публикует образ в GHCR с тегами `sha-<полный-хеш>` и `latest`.
- Ветка `develop` содержит историю красного теста нового требования и исправленного зелёного запуска.

## Ansible-развёртывание

Секреты хранятся в локальном зашифрованном Ansible Vault `ansible/secrets.yml`. Файлы `.env`, `secrets.yml` и `.vault_pass` исключены из Git.

При новом клонировании создай Vault следующими командами. В редакторе задай `ghcr_user: abakarmalachiev`, `db_password` и `grafana_password` с разными случайными значениями.

```bash
cd ansible
ansible-vault create secrets.yml
ansible-playbook deploy.yml --ask-vault-pass --ask-become-pass
ansible-playbook deploy.yml --ask-vault-pass --ask-become-pass
```

Плейбук разворачивает стек из GHCR в `/opt/photo`, копирует конфигурацию мониторинга и создаёт `.env` с режимом `0600`. Для уже принадлежащего текущему пользователю каталога `/opt/photo` передай `-e manage_system_directory=false`. Если локальный Compose работает одновременно, можно выделить Ansible отдельные порты командой `-e 'app_port=13000 prometheus_port=19090 grafana_port=13001'`. При неизменных образе и конфигурации повторный прогон даёт `changed=0`.

На macOS нужен запущенный Docker Desktop. Если контейнеры не видят файлы мониторинга в `/opt/photo`, задайте каталог мониторинга в домашней папке через `monitoring_mount_dir`. Например, из папки `ansible`, когда `/opt/photo` уже принадлежит текущему пользователю:

```bash
ansible-playbook deploy.yml --ask-vault-pass \
  -e "manage_system_directory=false" \
  -e "monitoring_mount_dir=$(cd ../monitoring && pwd)" \
  -e "app_port=13000 prometheus_port=19090 grafana_port=13001"
```

Повторите команду с теми же параметрами и проверьте `changed=0`. Для этого стенда запустите `APP_URL=http://127.0.0.1:13000 PROM_URL=http://127.0.0.1:19090 GRAFANA_URL=http://127.0.0.1:13001 ../scripts/check.sh`. Node Exporter на Docker Desktop собирает метрики контейнерного Linux-окружения.


## Структура репозитория

- `src/` — Express API, бизнес-правило, PostgreSQL, логи и метрики.
- `tests/unit/`, `tests/integration/` — Jest-тесты правила и API с PostgreSQL.
- `monitoring/` — Prometheus, алерты, Grafana provisioning и dashboard JSON.
- `ansible/`, `deploy/` — локальное развёртывание из GHCR и шаблон переменных.
- `scripts/check.sh` — самопроверка сервиса, мониторинга и ответа API.
- `docs/architecture.md` — схема стенда и путь изменения.
- `portfolio/` — паспорт проекта, презентация и отчёт со скриншотами этапов.

## Портфолио

- Паспорт проекта: [DOCX](portfolio/Паспорт_проекта_Малачиев_Абакар.docx) · [PDF](portfolio/Паспорт_проекта_Малачиев_Абакар.pdf)
- Презентация: [PPTX](portfolio/Презентация_Малачиев_Абакар.pptx) · [PDF](portfolio/Презентация_Малачиев_Абакар.pdf)
- Отчёт со скриншотами: [PDF](portfolio/Отчёт_этапы_0–13.pdf)
