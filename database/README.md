# Восстановление базы данных
Для восстановления вашей базы данных нужно положить дамп бд с названием файла `dump.sql` в директорию 
`.\restaurant-web-project\database\dump.sql`

# Если дамп еще не создан

Создание дампа БД (из корневой папки проекта)
```bash
pg_dump -U postgres -d restaurant --encoding=UTF8 > .\database\dump 
```

Создание дампа БД через докер (из корневой папки проекта)
```bash
docker compose exec -T db pg_dump -U {USER_NAME} -d {DB_NAME} --encoding=UTF8 > .\database\dump
```

Если при заполнении полей в БД использовался русский, значит в нём сбилась кодировка. Для восстановления русского языка
используйте команды:

```bash
 $content = Get-Content .\database\dump -Raw -Encoding Unicode
[System.IO.File]::WriteAllText(
    (Resolve-Path .\database\dump).Path,
    $content,
    [System.Text.UTF8Encoding]::new($false)
)
py -c "from pathlib import Path; p=Path('database/dump'); s=p.read_text(encoding='utf-8'); 
repaired=s.encode('cp866').decode('utf-8'); Path('database/dump').write_text(repaired, encoding='utf-8', newline='')"
```

# Последний шаг
После загрузки дампа со своей БД обновите в `.env` файле значение `POSTGRES_DB` на название вашей базы данных, например:
`POSTGRES_DB=my_database`