const KEY = "notes_demo_db";

function now() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getFullYear() +
    "-" +
    pad(d.getMonth() + 1) +
    "-" +
    pad(d.getDate()) +
    " " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes()) +
    ":" +
    pad(d.getSeconds())
  );
}

function seed() {
  return {
    users: [
      { id: 1, email: "bogdan@mail.ru", name: "Богдан", password: "12345" },
      { id: 2, email: "anya@mail.ru", name: "Аня", password: "12345" }
    ],
    notes: [
      {
        id: 1,
        user_id: 1,
        title: "Конспект по SQL",
        body: "SELECT, INSERT, UPDATE, DELETE и JOIN. Всё повторил, осталось сделать шпаргалку.",
        is_public: 0,
        created_at: "2026-12-20 18:10:00",
        updated_at: "2026-12-20 18:10:00"
      },
      {
        id: 2,
        user_id: 1,
        title: "Список книг на зиму",
        body: "Мастер и Маргарита\nПикник на обочине\nЦветы для Элджернона",
        is_public: 0,
        created_at: "2026-12-20 18:20:00",
        updated_at: "2026-12-20 18:20:00"
      },
      {
        id: 3,
        user_id: 1,
        title: "Идеи для проекта",
        body: "Веб-заметки с тегами и публичными ссылками. Показывать на защите.",
        is_public: 1,
        created_at: "2026-12-20 18:30:00",
        updated_at: "2026-12-20 18:30:00"
      },
      {
        id: 4,
        user_id: 2,
        title: "Рецепт блинов",
        body: "Молоко, яйца, мука, сахар, соль. Жарить по 2 минуты с каждой стороны.",
        is_public: 0,
        created_at: "2026-12-20 19:00:00",
        updated_at: "2026-12-20 19:00:00"
      }
    ],
    tags: [
      { id: 1, user_id: 1, name: "учёба" },
      { id: 2, user_id: 1, name: "личное" },
      { id: 3, user_id: 1, name: "работа" },
      { id: 4, user_id: 2, name: "дом" }
    ],
    note_tags: [
      { note_id: 1, tag_id: 1 },
      { note_id: 2, tag_id: 2 },
      { note_id: 3, tag_id: 3 },
      { note_id: 4, tag_id: 4 }
    ],
    next_user: 3,
    next_note: 5,
    next_tag: 5
  };
}

function load() {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (error) {
      localStorage.removeItem(KEY);
    }
  }
  const data = seed();
  localStorage.setItem(KEY, JSON.stringify(data));
  return data;
}

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function tagsOf(data, noteId) {
  return data.note_tags
    .filter((link) => link.note_id === noteId)
    .map((link) => data.tags.find((tag) => tag.id === link.tag_id))
    .filter(Boolean)
    .map((tag) => ({ id: tag.id, name: tag.name }));
}

function withTags(data, note) {
  return { ...note, tags: tagsOf(data, note.id) };
}

function setTags(data, userId, noteId, names) {
  data.note_tags = data.note_tags.filter((link) => link.note_id !== noteId);
  names.forEach((name) => {
    let tag = data.tags.find((item) => item.user_id === userId && item.name === name);
    if (!tag) {
      tag = { id: data.next_tag, user_id: userId, name: name };
      data.tags.push(tag);
      data.next_tag += 1;
    }
    data.note_tags.push({ note_id: noteId, tag_id: tag.id });
  });
}

function fail(message) {
  throw new Error(message);
}

export async function demoApi(path, options = {}) {
  const [route, query] = path.split("?");
  const params = new URLSearchParams(query || "");
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const data = load();

  if (route === "/api/register" && method === "POST") {
    if (data.users.some((user) => user.email === body.email)) {
      fail("Пользователь с такой почтой уже есть");
    }
    const user = { id: data.next_user, email: body.email, name: body.name, password: body.password };
    data.next_user += 1;
    data.users.push(user);
    save(data);
    return clone({ id: user.id, email: user.email, name: user.name });
  }

  if (route === "/api/login" && method === "POST") {
    const user = data.users.find((item) => item.email === body.email && item.password === body.password);
    if (!user) {
      fail("Неверная почта или пароль");
    }
    return clone({ id: user.id, email: user.email, name: user.name });
  }

  if (route === "/api/notes" && method === "GET") {
    const userId = Number(params.get("user_id"));
    const tag = params.get("tag");
    let notes = data.notes.filter((note) => note.user_id === userId);
    if (tag) {
      notes = notes.filter((note) => tagsOf(data, note.id).some((item) => item.name === tag));
    }
    notes = notes.slice().sort((a, b) => {
      if (a.updated_at === b.updated_at) return b.id - a.id;
      return a.updated_at < b.updated_at ? 1 : -1;
    });
    return clone({ items: notes.map((note) => withTags(data, note)) });
  }

  if (route === "/api/notes" && method === "POST") {
    if (!data.users.some((user) => user.id === body.user_id)) {
      fail("Пользователь не найден");
    }
    const time = now();
    const note = {
      id: data.next_note,
      user_id: body.user_id,
      title: body.title,
      body: body.body || "",
      is_public: body.is_public ? 1 : 0,
      created_at: time,
      updated_at: time
    };
    data.next_note += 1;
    data.notes.push(note);
    setTags(data, body.user_id, note.id, body.tags || []);
    save(data);
    return clone({ message: "Заметка создана", id: note.id });
  }

  const noteMatch = route.match(/^\/api\/notes\/(\d+)$/);
  if (noteMatch) {
    const noteId = Number(noteMatch[1]);
    const note = data.notes.find((item) => item.id === noteId);
    if (!note) {
      fail("Заметка не найдена");
    }
    if (method === "GET") {
      return clone(withTags(data, note));
    }
    if (method === "PUT") {
      if (body.title !== undefined && body.title !== null) note.title = body.title;
      if (body.body !== undefined && body.body !== null) note.body = body.body;
      if (body.is_public !== undefined && body.is_public !== null) note.is_public = body.is_public ? 1 : 0;
      note.updated_at = now();
      if (Array.isArray(body.tags)) {
        setTags(data, note.user_id, note.id, body.tags);
      }
      save(data);
      return clone({ message: "Заметка обновлена" });
    }
    if (method === "DELETE") {
      data.notes = data.notes.filter((item) => item.id !== noteId);
      data.note_tags = data.note_tags.filter((link) => link.note_id !== noteId);
      save(data);
      return clone({ message: "Заметка удалена" });
    }
  }

  if (route === "/api/tags" && method === "GET") {
    const userId = Number(params.get("user_id"));
    const items = data.tags
      .filter((tag) => tag.user_id === userId)
      .map((tag) => ({
        id: tag.id,
        name: tag.name,
        notes_count: data.notes.filter(
          (note) =>
            note.user_id === userId &&
            data.note_tags.some((link) => link.note_id === note.id && link.tag_id === tag.id)
        ).length
      }));
    return clone({ items });
  }

  const publicMatch = route.match(/^\/api\/public\/(\d+)$/);
  if (publicMatch) {
    const note = data.notes.find((item) => item.id === Number(publicMatch[1]) && item.is_public);
    if (!note) {
      fail("Заметка не найдена или закрыта");
    }
    return clone(withTags(data, note));
  }

  fail("Ошибка запроса");
}
