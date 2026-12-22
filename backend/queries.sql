INSERT INTO notes (user_id, title, body, is_public)
VALUES (1, 'План на неделю', 'Повторить SQL и доделать проект', 0);

SELECT id, user_id, title, body, is_public, created_at, updated_at
FROM notes
WHERE user_id = 1
ORDER BY updated_at DESC, id DESC;

SELECT id, user_id, title, body, is_public, created_at, updated_at
FROM notes
WHERE id = 1;

UPDATE notes
SET title = 'План на неделю (обновлено)', updated_at = datetime('now')
WHERE id = 1;

DELETE FROM notes
WHERE id = 5;

SELECT u.id, u.email, u.name, n.id AS note_id, n.title
FROM users u
JOIN notes n ON n.user_id = u.id
WHERE u.id = 1
ORDER BY n.id;

SELECT u.name, COUNT(n.id) AS notes_count
FROM users u
LEFT JOIN notes n ON n.user_id = u.id
GROUP BY u.id
ORDER BY notes_count DESC;
