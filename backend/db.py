import hashlib
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "my_app.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_password(password):
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def row_to_dict(row):
    return dict(row) if row is not None else None


def create_user(conn, email, name, password):
    cur = conn.execute(
        "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
        (email, name, hash_password(password)),
    )
    conn.commit()
    return cur.lastrowid


def get_user_by_email(conn, email):
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    return row_to_dict(row)


def get_user_by_id(conn, user_id):
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return row_to_dict(row)


def get_tags_for_note(conn, note_id):
    rows = conn.execute(
        """
        SELECT t.id, t.name
        FROM tags t
        JOIN note_tags nt ON nt.tag_id = t.id
        WHERE nt.note_id = ?
        ORDER BY t.name
        """,
        (note_id,),
    ).fetchall()
    return [dict(r) for r in rows]


def set_note_tags(conn, user_id, note_id, tag_names):
    conn.execute("DELETE FROM note_tags WHERE note_id = ?", (note_id,))
    for raw in tag_names:
        name = raw.strip().lower()
        if not name:
            continue
        conn.execute(
            "INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)",
            (user_id, name),
        )
        tag_id = conn.execute(
            "SELECT id FROM tags WHERE user_id = ? AND name = ?",
            (user_id, name),
        ).fetchone()["id"]
        conn.execute(
            "INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)",
            (note_id, tag_id),
        )
    conn.commit()


def create_note(conn, user_id, title, body="", is_public=0, tag_names=None):
    cur = conn.execute(
        "INSERT INTO notes (user_id, title, body, is_public) VALUES (?, ?, ?, ?)",
        (user_id, title, body, int(bool(is_public))),
    )
    note_id = cur.lastrowid
    conn.commit()
    if tag_names:
        set_note_tags(conn, user_id, note_id, tag_names)
    return note_id


def get_notes(conn, user_id, tag=None):
    if tag:
        rows = conn.execute(
            """
            SELECT DISTINCT n.*
            FROM notes n
            JOIN note_tags nt ON nt.note_id = n.id
            JOIN tags t ON t.id = nt.tag_id
            WHERE n.user_id = ? AND t.name = ?
            ORDER BY n.updated_at DESC, n.id DESC
            """,
            (user_id, tag.strip().lower()),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC, id DESC",
            (user_id,),
        ).fetchall()
    result = []
    for row in rows:
        note = dict(row)
        note["tags"] = get_tags_for_note(conn, note["id"])
        result.append(note)
    return result


def get_note_by_id(conn, note_id):
    row = conn.execute("SELECT * FROM notes WHERE id = ?", (note_id,)).fetchone()
    note = row_to_dict(row)
    if note is not None:
        note["tags"] = get_tags_for_note(conn, note_id)
    return note


def get_public_note(conn, note_id):
    row = conn.execute(
        "SELECT * FROM notes WHERE id = ? AND is_public = 1", (note_id,)
    ).fetchone()
    note = row_to_dict(row)
    if note is not None:
        note["tags"] = get_tags_for_note(conn, note_id)
    return note


def update_note(conn, note_id, title=None, body=None, is_public=None):
    fields = []
    values = []
    if title is not None:
        fields.append("title = ?")
        values.append(title)
    if body is not None:
        fields.append("body = ?")
        values.append(body)
    if is_public is not None:
        fields.append("is_public = ?")
        values.append(int(bool(is_public)))
    if not fields:
        return 0
    fields.append("updated_at = datetime('now')")
    values.append(note_id)
    cur = conn.execute(
        "UPDATE notes SET " + ", ".join(fields) + " WHERE id = ?", values
    )
    conn.commit()
    return cur.rowcount


def delete_note(conn, note_id):
    cur = conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    conn.commit()
    return cur.rowcount


def get_tags(conn, user_id):
    rows = conn.execute(
        """
        SELECT t.id, t.name, COUNT(nt.note_id) AS notes_count
        FROM tags t
        LEFT JOIN note_tags nt ON nt.tag_id = t.id
        WHERE t.user_id = ?
        GROUP BY t.id
        ORDER BY t.name
        """,
        (user_id,),
    ).fetchall()
    return [dict(r) for r in rows]


def get_user_with_notes(conn, user_id):
    user = get_user_by_id(conn, user_id)
    if user is None:
        return None
    user.pop("password_hash", None)
    user["notes"] = get_notes(conn, user_id)
    return user


def count_notes_by_user(conn):
    rows = conn.execute(
        """
        SELECT u.name, COUNT(n.id) AS notes_count
        FROM users u
        LEFT JOIN notes n ON n.user_id = u.id
        GROUP BY u.id
        ORDER BY notes_count DESC
        """
    ).fetchall()
    return [dict(r) for r in rows]
