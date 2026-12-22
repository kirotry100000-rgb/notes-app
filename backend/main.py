from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import db

app = FastAPI(title="Notes API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterIn(BaseModel):
    email: str
    name: str
    password: str


class LoginIn(BaseModel):
    email: str
    password: str


class NoteIn(BaseModel):
    user_id: int
    title: str
    body: str = ""
    tags: List[str] = []
    is_public: bool = False


class NoteUpdate(BaseModel):
    title: Optional[str] = None
    body: Optional[str] = None
    tags: Optional[List[str]] = None
    is_public: Optional[bool] = None


@app.post("/api/register")
def register(data: RegisterIn):
    conn = db.get_connection()
    try:
        if db.get_user_by_email(conn, data.email):
            raise HTTPException(status_code=400, detail="Пользователь с такой почтой уже есть")
        user_id = db.create_user(conn, data.email, data.name, data.password)
        user = db.get_user_by_id(conn, user_id)
        return {"id": user["id"], "email": user["email"], "name": user["name"]}
    finally:
        conn.close()


@app.post("/api/login")
def login(data: LoginIn):
    conn = db.get_connection()
    try:
        user = db.get_user_by_email(conn, data.email)
        if user is None or user["password_hash"] != db.hash_password(data.password):
            raise HTTPException(status_code=401, detail="Неверная почта или пароль")
        return {"id": user["id"], "email": user["email"], "name": user["name"]}
    finally:
        conn.close()


@app.get("/api/notes")
def read_notes(user_id: int, tag: Optional[str] = None):
    conn = db.get_connection()
    try:
        return {"items": db.get_notes(conn, user_id, tag)}
    finally:
        conn.close()


@app.post("/api/notes", status_code=201)
def create_note(data: NoteIn):
    conn = db.get_connection()
    try:
        if db.get_user_by_id(conn, data.user_id) is None:
            raise HTTPException(status_code=404, detail="Пользователь не найден")
        note_id = db.create_note(conn, data.user_id, data.title, data.body, data.is_public, data.tags)
        return {"message": "Заметка создана", "id": note_id}
    finally:
        conn.close()


@app.get("/api/notes/{note_id}")
def read_note(note_id: int):
    conn = db.get_connection()
    try:
        note = db.get_note_by_id(conn, note_id)
        if note is None:
            raise HTTPException(status_code=404, detail="Заметка не найдена")
        return note
    finally:
        conn.close()


@app.put("/api/notes/{note_id}")
def update_note(note_id: int, data: NoteUpdate):
    conn = db.get_connection()
    try:
        note = db.get_note_by_id(conn, note_id)
        if note is None:
            raise HTTPException(status_code=404, detail="Заметка не найдена")
        db.update_note(conn, note_id, data.title, data.body, data.is_public)
        if data.tags is not None:
            db.set_note_tags(conn, note["user_id"], note_id, data.tags)
        return {"message": "Заметка обновлена"}
    finally:
        conn.close()


@app.delete("/api/notes/{note_id}")
def remove_note(note_id: int):
    conn = db.get_connection()
    try:
        if db.delete_note(conn, note_id) == 0:
            raise HTTPException(status_code=404, detail="Заметка не найдена")
        return {"message": "Заметка удалена"}
    finally:
        conn.close()


@app.get("/api/tags")
def read_tags(user_id: int):
    conn = db.get_connection()
    try:
        return {"items": db.get_tags(conn, user_id)}
    finally:
        conn.close()


@app.get("/api/public/{note_id}")
def read_public_note(note_id: int):
    conn = db.get_connection()
    try:
        note = db.get_public_note(conn, note_id)
        if note is None:
            raise HTTPException(status_code=404, detail="Заметка не найдена или закрыта")
        return note
    finally:
        conn.close()
