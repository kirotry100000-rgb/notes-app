import db


def main():
    conn = db.get_connection()

    note_id = db.create_note(conn, 1, "Проверка CRUD", "Тестовая заметка", 0, ["тест"])
    print("CREATE: заметка создана, id =", note_id)

    notes = db.get_notes(conn, 1)
    print("READ: список заметок пользователя 1:")
    for note in notes:
        print("  #%d %s" % (note["id"], note["title"]))

    note = db.get_note_by_id(conn, note_id)
    print("READ по id: #%d %s" % (note["id"], note["title"]))

    db.update_note(conn, note_id, title="Проверка CRUD (изменено)")
    note = db.get_note_by_id(conn, note_id)
    print("UPDATE: новый заголовок:", note["title"])

    found = db.get_notes(conn, 1, "тест")
    print("SELECT с фильтром по тегу 'тест':", len(found), "заметка")

    deleted = db.delete_note(conn, note_id)
    print("DELETE: удалено строк:", deleted)

    user = db.get_user_with_notes(conn, 1)
    titles = ", ".join(n["title"] for n in user["notes"])
    print("JOIN один-ко-многим:", user["name"], "->", titles)

    print("GROUP BY, заметок у пользователей:")
    for row in db.count_notes_by_user(conn):
        print("  %s: %d" % (row["name"], row["notes_count"]))

    conn.close()


if __name__ == "__main__":
    main()
