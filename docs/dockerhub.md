# Публикация в Docker Hub

Локальный образ публикуется под двумя тегами: `1.0` и `latest`. Перед публикацией задайте в локальном `.env` настоящий `DOCKERHUB_USER` и `APP_IMAGE=<DOCKERHUB_USER>/photo-api:1.0`, затем выполните:

```bash
set -a
. ./.env
set +a
docker login --username "$DOCKERHUB_USER"
docker compose build app
docker tag "$APP_IMAGE" "$DOCKERHUB_USER/photo-api:latest"
docker push "$DOCKERHUB_USER/photo-api:1.0"
docker push "$DOCKERHUB_USER/photo-api:latest"
```

`docker login` запрашивает пароль или access token интерактивно. Секреты не помещаются в аргументы команд, Git или README.

Проверка публикации:

```bash
docker pull "$DOCKERHUB_USER/photo-api:1.0"
docker pull "$DOCKERHUB_USER/photo-api:latest"
docker image inspect "$DOCKERHUB_USER/photo-api:1.0" --format '{{.Id}}'
docker image inspect "$DOCKERHUB_USER/photo-api:latest" --format '{{.Id}}'
```

Оба тега должны указывать на один ID образа. Страница образа и список тегов будут внесены в README после первой публикации.
