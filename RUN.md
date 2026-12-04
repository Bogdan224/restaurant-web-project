## Запуск проекта через Docker

### Требования

Перед запуском необходимо установить:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- WSL 2 (для Windows)

### Подготовка

1. Склонируйте репозиторий или скопируйте проект на компьютер.
2. Убедитесь, что в корневой директории проекта находится файл `.env`.
3. Если файла `.env` нет, создайте его на основе `.env.example` и укажите параметры подключения к базе данных:

```env
POSTGRES_DB=restaurant
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
```

### Сборка и запуск

Выполните команды в PowerShell из корневой директории проекта:

```bash
docker compose build
docker compose up -d
```

Или используйте одну команду для сборки и запуска:

```bash
docker compose up -d --build
```

### Проверка состояния контейнеров

```bash
docker compose ps
```

### Просмотр логов

Все сервисы:

```bash
docker compose logs -f
```

Только backend:

```bash
docker compose logs -f api
```

Только frontend:

```bash
docker compose logs -f web
```

База данных:

```bash
docker compose logs -f db
```

### Доступ к приложению

После успешного запуска приложение доступно по адресу:

**http://localhost:8081**

### Остановка проекта

Остановить контейнеры:

```bash
docker compose stop
```

Остановить и удалить контейнеры:

```bash
docker compose down
```

При этом данные PostgreSQL сохраняются в Docker volume.

Чтобы полностью удалить контейнеры вместе с данными базы данных:

```bash
docker compose down -v
```

**Внимание:** команда `docker compose down -v` удаляет Docker volume с данными PostgreSQL. Используйте её только если действительно хотите удалить базу данных.

### Повторный запуск

Для повторного запуска уже созданных контейнеров:

```bash
docker compose up -d
```

Для пересборки образов после изменений исходного кода:

```bash
docker compose up -d --build
```

### База данных

При первом запуске PostgreSQL автоматически инициализируется из резервной копии `database/restaurant_dump`.

Восстановление выполняется только при создании нового, пустого Docker volume. При последующих запусках существующие данные сохраняются.