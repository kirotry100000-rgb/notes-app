import sqlite3
from pathlib import Path

from db import hash_password

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "my_app.db"
SCHEMA_PATH = BASE_DIR / "schema.sql"

SEED_USERS = [
    ("bogdan@mail.ru", "Богдан", "12345"),
    ("anya@mail.ru", "Аня", "12345"),
]

SEED_NOTES = [
    (1, "Конспект по SQL", "SELECT, INSERT, UPDATE, DELETE и JOIN. Всё повторил, осталось сделать шпаргалку.", 0),
    (1, "Список книг на зиму", "Мастер и Маргарита\nПикник на обочине\nЦветы для Элджернона", 0),
    (1, "Идеи для проекта", "Веб-заметки с тегами и публичными ссылками. Показывать на защите.", 1),
    (2, "Рецепт блинов", "Молоко, яйца, мука, сахар, соль. Жарить по 2 минуты с каждой стороны.", 0),
]

SEED_TAGS = [
    (1, "учёба"),
    (1, "личное"),
    (1, "работа"),
    (2, "дом"),
]

SEED_NOTE_TAGS = [
    (1, 1),
    (2, 2),
    (3, 3),
    (4, 4),
]


def main():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")
    schema = SCHEMA_PATH.read_text(encoding="utf-8")
    conn.executescript(schema)

    users_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if users_count == 0:
        conn.executemany(
            "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
            [(email, name, hash_password(password)) for email, name, password in SEED_USERS],
        )
        conn.executemany(
            "INSERT INTO notes (user_id, title, body, is_public) VALUES (?, ?, ?, ?)",
            SEED_NOTES,
        )
        conn.executemany("INSERT INTO tags (user_id, name) VALUES (?, ?)", SEED_TAGS)
        conn.executemany("INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)", SEED_NOTE_TAGS)
        conn.commit()

    tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
    counts = {
        "users": conn.execute("SELECT COUNT(*) FROM users").fetchone()[0],
        "notes": conn.execute("SELECT COUNT(*) FROM notes").fetchone()[0],
        "tags": conn.execute("SELECT COUNT(*) FROM tags").fetchone()[0],
        "note_tags": conn.execute("SELECT COUNT(*) FROM note_tags").fetchone()[0],
    }
    conn.close()

    print("База данных создана:", DB_PATH.name)
    print("Таблицы:", ", ".join(tables))
    print("Записей:", ", ".join(f"{k}={v}" for k, v in counts.items()))


if __name__ == "__main__":
    main()
