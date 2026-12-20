# Архитектура «КадрМастер — фотосалон»

## Стенд

```mermaid
flowchart TB
  C[Клиент / curl] -->|HTTP :3000| A[app: Node.js 20 + Express<br/>GET /api/photo-orders]
  A -->|SQL :5432| DB[(PostgreSQL 16<br/>том postgres_data)]
  P[Prometheus :9090] -->|scrape /metrics каждые 15 с| A
  P -->|scrape :9100| N[node-exporter]
  P -->|scrape :9090| P
  G[Grafana :3001] -->|PromQL| P
  E[Инженер] --> G
```

## Путь изменения

```mermaid
flowchart LR
  F[feature/*] -->|Pull Request| D[develop]
  D --> R[release/1.0.0]
  R -->|Pull Request| M[main]
  M --> L[GitHub Actions: lint → test → build-and-push]
  L --> H[GHCR: sha-* и latest]
  H --> A[Ansible: /opt/photo]
```

Система сохраняет заявки фотосалона в PostgreSQL. Приложение выдаёт срок готовности из бизнес-правила `standard → 24 ч`, `urgent → 2 ч`, `express → 1 ч`; Prometheus собирает системные и HTTP-метрики, а также число созданных фотозаказов.
