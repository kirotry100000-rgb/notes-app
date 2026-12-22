import "./style.css";
import { demoApi } from "./demo.js";

const API = "http://localhost:8000";
let demo = false;

const app = document.getElementById("app");

let state = {
  user: JSON.parse(localStorage.getItem("notes_user") || "null"),
  notes: [],
  tags: [],
  activeTag: "",
  editor: null,
  authMode: "login",
  error: ""
};

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function api(path, options = {}) {
  if (!demo) {
    try {
      const response = await fetch(API + path, {
        headers: { "Content-Type": "application/json" },
        ...options
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || "Ошибка запроса");
      }
      return data;
    } catch (error) {
      const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
      if (error instanceof TypeError && !local) {
        demo = true;
      } else {
        throw error;
      }
    }
  }
  return demoApi(path, options);
}

function formatDate(value) {
  if (!value) return "";
  return value.slice(0, 16).replace("T", " ");
}

function setUser(user) {
  state.user = user;
  if (user) {
    localStorage.setItem("notes_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("notes_user");
  }
}

async function loadNotes() {
  const tag = state.activeTag ? "&tag=" + encodeURIComponent(state.activeTag) : "";
  const [notes, tags] = await Promise.all([
    api("/api/notes?user_id=" + state.user.id + tag),
    api("/api/tags?user_id=" + state.user.id)
  ]);
  state.notes = notes.items;
  state.tags = tags.items;
  render();
}

function renderAuth() {
  const isLogin = state.authMode === "login";
  app.innerHTML = `
    <div class="auth">
      <h1>Заметки</h1>
      <p class="subtitle">Личные заметки с тегами и публичными ссылками</p>
      <form id="authForm" class="card">
        ${isLogin ? "" : `<label>Имя<input name="name" required autocomplete="off"></label>`}
        <label>Почта<input name="email" type="email" required value="bogdan@mail.ru"></label>
        <label>Пароль<input name="password" type="password" required value="12345"></label>
        <button type="submit">${isLogin ? "Войти" : "Зарегистрироваться"}</button>
        <button type="button" class="link" id="switchAuth">${isLogin ? "Нет аккаунта? Регистрация" : "Уже есть аккаунт? Войти"}</button>
        <p class="error">${esc(state.error)}</p>
      </form>
    </div>
  `;
  document.getElementById("switchAuth").onclick = () => {
    state.authMode = isLogin ? "register" : "login";
    state.error = "";
    render();
  };
  document.getElementById("authForm").onsubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    try {
      const body = {
        email: form.get("email"),
        password: form.get("password")
      };
      if (!isLogin) body.name = form.get("name");
      const user = await api(isLogin ? "/api/login" : "/api/register", {
        method: "POST",
        body: JSON.stringify(body)
      });
      state.error = "";
      setUser(user);
      await loadNotes();
    } catch (error) {
      state.error = error.message;
      render();
    }
  };
}

function renderList() {
  if (!state.notes.length) {
    return `<p class="empty">Заметок пока нет</p>`;
  }
  return state.notes
    .map((note) => {
      const tags = note.tags.map((t) => `<span class="chip">${esc(t.name)}</span>`).join("");
      const preview = (note.body || "").replace(/\s+/g, " ").slice(0, 90);
      return `
        <article class="note card" data-id="${note.id}">
          <h3>${esc(note.title)}</h3>
          <p class="preview">${esc(preview)}</p>
          <div class="note-footer">
            <span class="date">${formatDate(note.updated_at || note.created_at)}</span>
            ${tags}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderEditor() {
  const note = state.editor;
  const isNew = !note.id;
  const tagsValue = (note.tags || []).map((t) => (typeof t === "string" ? t : t.name)).join(", ");
  return `
    <form id="noteForm" class="card editor">
      <h2>${isNew ? "Новая заметка" : "Заметка"}</h2>
      <label>Заголовок<input name="title" required value="${esc(note.title || "")}"></label>
      <label>Текст<textarea name="body" rows="7">${esc(note.body || "")}</textarea></label>
      <label>Теги (через запятую)<input name="tags" value="${esc(tagsValue)}" autocomplete="off"></label>
      <label class="check"><input type="checkbox" name="is_public" ${note.is_public ? "checked" : ""}> Публичная ссылка</label>
      <div class="actions">
        <button type="submit">Сохранить</button>
        <button type="button" class="ghost" id="cancelNote">Отмена</button>
        ${isNew ? "" : `<button type="button" class="danger" id="deleteNote">Удалить</button>`}
      </div>
      ${note.publicUrl ? `<p class="public-link">Ссылка: <a href="${esc(note.publicUrl)}" target="_blank">${esc(note.publicUrl)}</a></p>` : ""}
      <p class="error">${esc(state.error)}</p>
    </form>
  `;
}

function renderApp() {
  const tags = state.tags
    .map(
      (tag) => `<button class="tag ${state.activeTag === tag.name ? "active" : ""}" data-tag="${esc(tag.name)}">${esc(tag.name)} <span>${tag.notes_count}</span></button>`
    )
    .join("");
  app.innerHTML = `
    <header>
      <h1>Заметки</h1>
      <div class="user">
        <span>${esc(state.user.name)}</span>
        <button id="logout" class="ghost small">Выйти</button>
      </div>
    </header>
    <div class="layout">
      <aside class="sidebar">
        <button class="tag ${state.activeTag ? "" : "active"}" data-tag="">Все заметки</button>
        ${tags}
      </aside>
      <main>
        <div class="topbar">
          <h2>${state.activeTag ? "Тег: " + esc(state.activeTag) : "Мои заметки"}</h2>
          <button id="newNote">Новая заметка</button>
        </div>
        ${state.editor ? renderEditor() : ""}
        <section class="list">${renderList()}</section>
        <p class="error">${esc(state.error)}</p>
      </main>
    </div>
  `;

  document.getElementById("logout").onclick = () => {
    setUser(null);
    state.notes = [];
    state.editor = null;
    render();
  };
  document.getElementById("newNote").onclick = () => {
    state.editor = { title: "", body: "", tags: [], is_public: 0 };
    state.error = "";
    render();
  };
  document.querySelectorAll(".tag").forEach((button) => {
    button.onclick = () => {
      state.activeTag = button.dataset.tag;
      state.editor = null;
      loadNotes();
    };
  });
  document.querySelectorAll(".note").forEach((card) => {
    card.onclick = () => {
      const id = Number(card.dataset.id);
      const note = state.notes.find((item) => item.id === id);
      state.editor = {
        ...JSON.parse(JSON.stringify(note)),
        publicUrl: note.is_public ? location.href.split("#")[0] + "#public/" + note.id : ""
      };
      state.error = "";
      render();
    };
  });

  if (state.editor) {
    document.getElementById("cancelNote").onclick = () => {
      state.editor = null;
      state.error = "";
      render();
    };
    const form = document.getElementById("noteForm");
    form.onsubmit = async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const body = {
        title: data.get("title").trim(),
        body: data.get("body"),
        tags: data.get("tags").split(",").map((tag) => tag.trim()).filter(Boolean),
        is_public: data.get("is_public") === "on"
      };
      try {
        if (state.editor.id) {
          await api("/api/notes/" + state.editor.id, {
            method: "PUT",
            body: JSON.stringify(body)
          });
        } else {
          await api("/api/notes", {
            method: "POST",
            body: JSON.stringify({ ...body, user_id: state.user.id })
          });
        }
        state.editor = null;
        state.error = "";
        await loadNotes();
      } catch (error) {
        state.error = error.message;
        render();
      }
    };
    const deleteButton = document.getElementById("deleteNote");
    if (deleteButton) {
      deleteButton.onclick = async () => {
        try {
          await api("/api/notes/" + state.editor.id, { method: "DELETE" });
          state.editor = null;
          state.error = "";
          await loadNotes();
        } catch (error) {
          state.error = error.message;
          render();
        }
      };
    }
  }
}

async function renderPublic(id) {
  app.innerHTML = `<div class="public"><p>Загрузка...</p></div>`;
  try {
    const note = await api("/api/public/" + id);
    app.innerHTML = `
      <div class="public card">
        <p class="label">Публичная заметка</p>
        <h1>${esc(note.title)}</h1>
        <p class="body">${esc(note.body).replace(/\n/g, "<br>")}</p>
        <p class="date">${formatDate(note.updated_at || note.created_at)}</p>
      </div>
    `;
  } catch (error) {
    app.innerHTML = `<div class="public card"><h1>Заметка не найдена</h1><p>${esc(error.message)}</p></div>`;
  }
}

function render() {
  const publicId = location.hash.match(/^#public\/(\d+)$/);
  if (publicId) {
    renderPublic(publicId[1]);
    return;
  }
  if (!state.user) {
    renderAuth();
    return;
  }
  renderApp();
}

render();

if (state.user || /^#public\//.test(location.hash)) {
  if (state.user) {
    loadNotes().catch(() => {});
  }
}

window.addEventListener("hashchange", render);
