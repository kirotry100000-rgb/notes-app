(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))s(r);new MutationObserver(r=>{for(const d of r)if(d.type==="childList")for(const n of d.addedNodes)n.tagName==="LINK"&&n.rel==="modulepreload"&&s(n)}).observe(document,{childList:!0,subtree:!0});function a(r){const d={};return r.integrity&&(d.integrity=r.integrity),r.referrerPolicy&&(d.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?d.credentials="include":r.crossOrigin==="anonymous"?d.credentials="omit":d.credentials="same-origin",d}function s(r){if(r.ep)return;r.ep=!0;const d=a(r);fetch(r.href,d)}})();const $="notes_demo_db";function N(){const e=new Date,t=a=>String(a).padStart(2,"0");return e.getFullYear()+"-"+t(e.getMonth()+1)+"-"+t(e.getDate())+" "+t(e.getHours())+":"+t(e.getMinutes())+":"+t(e.getSeconds())}function M(){return{users:[{id:1,email:"bogdan@mail.ru",name:"Богдан",password:"12345"},{id:2,email:"anya@mail.ru",name:"Аня",password:"12345"}],notes:[{id:1,user_id:1,title:"Конспект по SQL",body:"SELECT, INSERT, UPDATE, DELETE и JOIN. Всё повторил, осталось сделать шпаргалку.",is_public:0,created_at:"2026-12-20 18:10:00",updated_at:"2026-12-20 18:10:00"},{id:2,user_id:1,title:"Список книг на зиму",body:`Мастер и Маргарита
Пикник на обочине
Цветы для Элджернона`,is_public:0,created_at:"2026-12-20 18:20:00",updated_at:"2026-12-20 18:20:00"},{id:3,user_id:1,title:"Идеи для проекта",body:"Веб-заметки с тегами и публичными ссылками. Показывать на защите.",is_public:1,created_at:"2026-12-20 18:30:00",updated_at:"2026-12-20 18:30:00"},{id:4,user_id:2,title:"Рецепт блинов",body:"Молоко, яйца, мука, сахар, соль. Жарить по 2 минуты с каждой стороны.",is_public:0,created_at:"2026-12-20 19:00:00",updated_at:"2026-12-20 19:00:00"}],tags:[{id:1,user_id:1,name:"учёба"},{id:2,user_id:1,name:"личное"},{id:3,user_id:1,name:"работа"},{id:4,user_id:2,name:"дом"}],note_tags:[{note_id:1,tag_id:1},{note_id:2,tag_id:2},{note_id:3,tag_id:3},{note_id:4,tag_id:4}],next_user:3,next_note:5,next_tag:5}}function x(){const e=localStorage.getItem($);if(e)try{return JSON.parse(e)}catch{localStorage.removeItem($)}const t=M();return localStorage.setItem($,JSON.stringify(t)),t}function v(e){localStorage.setItem($,JSON.stringify(e))}function f(e){return JSON.parse(JSON.stringify(e))}function L(e,t){return e.note_tags.filter(a=>a.note_id===t).map(a=>e.tags.find(s=>s.id===a.tag_id)).filter(Boolean).map(a=>({id:a.id,name:a.name}))}function S(e,t){return{...t,tags:L(e,t.id)}}function O(e,t,a,s){e.note_tags=e.note_tags.filter(r=>r.note_id!==a),s.forEach(r=>{let d=e.tags.find(n=>n.user_id===t&&n.name===r);d||(d={id:e.next_tag,user_id:t,name:r},e.tags.push(d),e.next_tag+=1),e.note_tags.push({note_id:a,tag_id:d.id})})}function h(e){throw new Error(e)}async function A(e,t={}){const[a,s]=e.split("?"),r=new URLSearchParams(s||""),d=(t.method||"GET").toUpperCase(),n=t.body?JSON.parse(t.body):{},o=x();if(a==="/api/register"&&d==="POST"){o.users.some(l=>l.email===n.email)&&h("Пользователь с такой почтой уже есть");const c={id:o.next_user,email:n.email,name:n.name,password:n.password};return o.next_user+=1,o.users.push(c),v(o),f({id:c.id,email:c.email,name:c.name})}if(a==="/api/login"&&d==="POST"){const c=o.users.find(l=>l.email===n.email&&l.password===n.password);return c||h("Неверная почта или пароль"),f({id:c.id,email:c.email,name:c.name})}if(a==="/api/notes"&&d==="GET"){const c=Number(r.get("user_id")),l=r.get("tag");let u=o.notes.filter(m=>m.user_id===c);return l&&(u=u.filter(m=>L(o,m.id).some(b=>b.name===l))),u=u.slice().sort((m,b)=>m.updated_at===b.updated_at?b.id-m.id:m.updated_at<b.updated_at?1:-1),f({items:u.map(m=>S(o,m))})}if(a==="/api/notes"&&d==="POST"){o.users.some(u=>u.id===n.user_id)||h("Пользователь не найден");const c=N(),l={id:o.next_note,user_id:n.user_id,title:n.title,body:n.body||"",is_public:n.is_public?1:0,created_at:c,updated_at:c};return o.next_note+=1,o.notes.push(l),O(o,n.user_id,l.id,n.tags||[]),v(o),f({message:"Заметка создана",id:l.id})}const E=a.match(/^\/api\/notes\/(\d+)$/);if(E){const c=Number(E[1]),l=o.notes.find(u=>u.id===c);if(l||h("Заметка не найдена"),d==="GET")return f(S(o,l));if(d==="PUT")return n.title!==void 0&&n.title!==null&&(l.title=n.title),n.body!==void 0&&n.body!==null&&(l.body=n.body),n.is_public!==void 0&&n.is_public!==null&&(l.is_public=n.is_public?1:0),l.updated_at=N(),Array.isArray(n.tags)&&O(o,l.user_id,l.id,n.tags),v(o),f({message:"Заметка обновлена"});if(d==="DELETE")return o.notes=o.notes.filter(u=>u.id!==c),o.note_tags=o.note_tags.filter(u=>u.note_id!==c),v(o),f({message:"Заметка удалена"})}if(a==="/api/tags"&&d==="GET"){const c=Number(r.get("user_id")),l=o.tags.filter(u=>u.user_id===c).map(u=>({id:u.id,name:u.name,notes_count:o.notes.filter(m=>m.user_id===c&&o.note_tags.some(b=>b.note_id===m.id&&b.tag_id===u.id)).length}));return f({items:l})}const T=a.match(/^\/api\/public\/(\d+)$/);if(T){const c=o.notes.find(l=>l.id===Number(T[1])&&l.is_public);return c||h("Заметка не найдена или закрыта"),f(S(o,c))}h("Ошибка запроса")}const B="http://localhost:8000";let I=!1;const y=document.getElementById("app");let i={user:JSON.parse(localStorage.getItem("notes_user")||"null"),notes:[],tags:[],activeTag:"",editor:null,authMode:"login",error:""};function p(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}async function _(e,t={}){if(!I)try{const a=await fetch(B+e,{headers:{"Content-Type":"application/json"},...t}),s=await a.json().catch(()=>({}));if(!a.ok)throw new Error(s.detail||"Ошибка запроса");return s}catch(a){const s=location.hostname==="localhost"||location.hostname==="127.0.0.1";if(a instanceof TypeError&&!s)I=!0;else throw a}return A(e,t)}function P(e){return e?e.slice(0,16).replace("T"," "):""}function J(e){i.user=e,e?localStorage.setItem("notes_user",JSON.stringify(e)):localStorage.removeItem("notes_user")}async function w(){const e=i.activeTag?"&tag="+encodeURIComponent(i.activeTag):"",[t,a]=await Promise.all([_("/api/notes?user_id="+i.user.id+e),_("/api/tags?user_id="+i.user.id)]);i.notes=t.items,i.tags=a.items,g()}function D(){const e=i.authMode==="login";y.innerHTML=`
    <div class="auth">
      <h1>Заметки</h1>
      <p class="subtitle">Личные заметки с тегами и публичными ссылками</p>
      <form id="authForm" class="card">
        ${e?"":'<label>Имя<input name="name" required autocomplete="off"></label>'}
        <label>Почта<input name="email" type="email" required value="bogdan@mail.ru"></label>
        <label>Пароль<input name="password" type="password" required value="12345"></label>
        <button type="submit">${e?"Войти":"Зарегистрироваться"}</button>
        <button type="button" class="link" id="switchAuth">${e?"Нет аккаунта? Регистрация":"Уже есть аккаунт? Войти"}</button>
        <p class="error">${p(i.error)}</p>
      </form>
    </div>
  `,document.getElementById("switchAuth").onclick=()=>{i.authMode=e?"register":"login",i.error="",g()},document.getElementById("authForm").onsubmit=async t=>{t.preventDefault();const a=new FormData(t.target);try{const s={email:a.get("email"),password:a.get("password")};e||(s.name=a.get("name"));const r=await _(e?"/api/login":"/api/register",{method:"POST",body:JSON.stringify(s)});i.error="",J(r),await w()}catch(s){i.error=s.message,g()}}}function U(){return i.notes.length?i.notes.map(e=>{const t=e.tags.map(s=>`<span class="chip">${p(s.name)}</span>`).join(""),a=(e.body||"").replace(/\s+/g," ").slice(0,90);return`
        <article class="note card" data-id="${e.id}">
          <h3>${p(e.title)}</h3>
          <p class="preview">${p(a)}</p>
          <div class="note-footer">
            <span class="date">${P(e.updated_at||e.created_at)}</span>
            ${t}
          </div>
        </article>
      `}).join(""):'<p class="empty">Заметок пока нет</p>'}function q(){const e=i.editor,t=!e.id,a=(e.tags||[]).map(s=>typeof s=="string"?s:s.name).join(", ");return`
    <form id="noteForm" class="card editor">
      <h2>${t?"Новая заметка":"Заметка"}</h2>
      <label>Заголовок<input name="title" required value="${p(e.title||"")}"></label>
      <label>Текст<textarea name="body" rows="7">${p(e.body||"")}</textarea></label>
      <label>Теги (через запятую)<input name="tags" value="${p(a)}" autocomplete="off"></label>
      <label class="check"><input type="checkbox" name="is_public" ${e.is_public?"checked":""}> Публичная ссылка</label>
      <div class="actions">
        <button type="submit">Сохранить</button>
        <button type="button" class="ghost" id="cancelNote">Отмена</button>
        ${t?"":'<button type="button" class="danger" id="deleteNote">Удалить</button>'}
      </div>
      ${e.publicUrl?`<p class="public-link">Ссылка: <a href="${p(e.publicUrl)}" target="_blank">${p(e.publicUrl)}</a></p>`:""}
      <p class="error">${p(i.error)}</p>
    </form>
  `}function k(){const e=i.tags.map(t=>`<button class="tag ${i.activeTag===t.name?"active":""}" data-tag="${p(t.name)}">${p(t.name)} <span>${t.notes_count}</span></button>`).join("");if(y.innerHTML=`
    <header>
      <h1>Заметки</h1>
      <div class="user">
        <span>${p(i.user.name)}</span>
        <button id="logout" class="ghost small">Выйти</button>
      </div>
    </header>
    <div class="layout">
      <aside class="sidebar">
        <button class="tag ${i.activeTag?"":"active"}" data-tag="">Все заметки</button>
        ${e}
      </aside>
      <main>
        <div class="topbar">
          <h2>${i.activeTag?"Тег: "+p(i.activeTag):"Мои заметки"}</h2>
          <button id="newNote">Новая заметка</button>
        </div>
        ${i.editor?q():""}
        <section class="list">${U()}</section>
        <p class="error">${p(i.error)}</p>
      </main>
    </div>
  `,document.getElementById("logout").onclick=()=>{J(null),i.notes=[],i.editor=null,g()},document.getElementById("newNote").onclick=()=>{i.editor={title:"",body:"",tags:[],is_public:0},i.error="",g()},document.querySelectorAll(".tag").forEach(t=>{t.onclick=()=>{i.activeTag=t.dataset.tag,i.editor=null,w()}}),document.querySelectorAll(".note").forEach(t=>{t.onclick=()=>{const a=Number(t.dataset.id),s=i.notes.find(r=>r.id===a);i.editor={...JSON.parse(JSON.stringify(s)),publicUrl:s.is_public?location.href.split("#")[0]+"#public/"+s.id:""},i.error="",g()}}),i.editor){document.getElementById("cancelNote").onclick=()=>{i.editor=null,i.error="",g()};const t=document.getElementById("noteForm");t.onsubmit=async s=>{s.preventDefault();const r=new FormData(t),d={title:r.get("title").trim(),body:r.get("body"),tags:r.get("tags").split(",").map(n=>n.trim()).filter(Boolean),is_public:r.get("is_public")==="on"};try{i.editor.id?await _("/api/notes/"+i.editor.id,{method:"PUT",body:JSON.stringify(d)}):await _("/api/notes",{method:"POST",body:JSON.stringify({...d,user_id:i.user.id})}),i.editor=null,i.error="",await w()}catch(n){i.error=n.message,g()}};const a=document.getElementById("deleteNote");a&&(a.onclick=async()=>{try{await _("/api/notes/"+i.editor.id,{method:"DELETE"}),i.editor=null,i.error="",await w()}catch(s){i.error=s.message,g()}})}}async function F(e){y.innerHTML='<div class="public"><p>Загрузка...</p></div>';try{const t=await _("/api/public/"+e);y.innerHTML=`
      <div class="public card">
        <p class="label">Публичная заметка</p>
        <h1>${p(t.title)}</h1>
        <p class="body">${p(t.body).replace(/\n/g,"<br>")}</p>
        <p class="date">${P(t.updated_at||t.created_at)}</p>
      </div>
    `}catch(t){y.innerHTML=`<div class="public card"><h1>Заметка не найдена</h1><p>${p(t.message)}</p></div>`}}function g(){const e=location.hash.match(/^#public\/(\d+)$/);if(e){F(e[1]);return}if(!i.user){D();return}k()}g();(i.user||/^#public\//.test(location.hash))&&i.user&&w().catch(()=>{});window.addEventListener("hashchange",g);
