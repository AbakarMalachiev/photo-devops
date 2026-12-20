#!/usr/bin/env bash
set -uo pipefail
APP="${APP_URL:-http://127.0.0.1:3000}"
PROM="${PROM_URL:-http://127.0.0.1:9090}"
GRAFANA="${GRAFANA_URL:-http://127.0.0.1:3001}"
OK=0
FAIL=0

ok() { printf '[OK] %s\n' "$1"; OK=$((OK + 1)); }
fail() { printf '[FAIL] %s\n' "$1"; FAIL=$((FAIL + 1)); }

if curl -fsS "$APP/" >/dev/null; then ok 'приложение отвечает'; else fail 'приложение не отвечает'; fi
if curl -fsS "$APP/health" | grep '"db":"up"' >/dev/null; then ok 'база подключена'; else fail 'база недоступна'; fi
if curl -fsS "$APP/metrics" | grep 'http_requests_total' >/dev/null; then ok 'метрики отдаются'; else fail 'метрик нет'; fi
if curl -fsS "$APP/api/photo-orders" >/dev/null; then ok 'API /api/photo-orders работает'; else fail 'API /api/photo-orders не работает'; fi

TARGETS="$(curl -fsS "$PROM/api/v1/targets" 2>/dev/null || true)"
UP="$(printf '%s' "$TARGETS" | grep -o '"health":"up"' | wc -l | tr -d ' ')"
if [ "$UP" = '3' ]; then ok 'Prometheus: целей UP — 3'; else fail "Prometheus: UP=$UP, ожидалось 3"; fi
if curl -fsS "$GRAFANA/api/health" >/dev/null; then ok 'Grafana отвечает'; else fail 'Grafana не отвечает'; fi

ERRORS="$(docker compose logs app 2>/dev/null | grep -c '"level":"error"' || true)"
printf 'Строк с ошибками в логах app: %s\n' "${ERRORS:-0}"
printf 'Итого: OK=%s, FAIL=%s\n' "$OK" "$FAIL"
[ "$FAIL" -eq 0 ]
