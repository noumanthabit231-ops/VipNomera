"use client";

import { LogOut, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type AdminListing = {
  id: string;
  phone: string;
  contact_phone: string;
  title: string;
  operator: string;
  price: number;
  category: string;
  status: string;
  owner_telegram_id: string;
  created_at: string;
  profiles?: { first_name?: string; username?: string | null } | null;
};

function formatPrice(price: number) {
  return `${new Intl.NumberFormat("ru-RU").format(price)} ₸`;
}

const OPERATORS = ["Beeline", "Tele2", "ALTEL", "activ", "Kcell"];
const CATEGORIES = ["Обычные", "Красивые", "Бизнес"];

function isAdminOwned(item: AdminListing) {
  return item.owner_telegram_id === "admin" || item.owner_telegram_id === "demo";
}

function EditForm({ item, onSaved, onCancel }: { item?: AdminListing; onSaved: (item: AdminListing) => void; onCancel: () => void }) {
  const [phone, setPhone] = useState(item ? item.phone.replace(/\D/g, "").slice(-10) : "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [operator, setOperator] = useState(item?.operator ?? "Beeline");
  const [category, setCategory] = useState(item?.category ?? "Красивые");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(item ? `/api/admin/listings?id=${encodeURIComponent(item.id)}` : "/api/admin/listings", {
        method: item ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, price: Number(price), title, operator, category }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось сохранить");
      onSaved(data.listing);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Не удалось сохранить");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-edit" onSubmit={save}>
      <label className="field-group"><span>Номер</span><div className="phone-input"><b>+7</b><input inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} required /></div></label>
      <label className="field-group"><span>Цена, ₸</span><input inputMode="numeric" value={price ? new Intl.NumberFormat("ru-RU").format(Number(price)).replace(/\u00a0/g, " ") : ""} onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 12))} required /></label>
      <div className="admin-edit-row">
        <label className="field-group"><span>Оператор</span><select value={operator} onChange={(e) => setOperator(e.target.value)}>{OPERATORS.map((op) => <option key={op}>{op}</option>)}</select></label>
        <label className="field-group"><span>Категория</span><select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      <label className="field-group"><span>Описание</span><input maxLength={80} value={title} placeholder="Например: зеркальный номер" onChange={(e) => setTitle(e.target.value)} required /></label>
      {error && <div className="form-error">{error}</div>}
      <div className="my-listing-actions">
        <button type="button" className="my-listing-cancel" onClick={onCancel} disabled={busy}>Отмена</button>
        <button type="submit" className="my-listing-save" disabled={busy}>{busy ? "Сохраняем…" : item ? "Сохранить" : "Добавить"}</button>
      </div>
    </form>
  );
}

function ownerLabel(item: AdminListing) {
  if (item.owner_telegram_id === "admin") return "Канал / админ";
  if (item.owner_telegram_id === "demo") return "Сайт";
  const name = item.profiles?.first_name ?? "Пользователь";
  return item.profiles?.username ? `${name} (@${item.profiles.username})` : name;
}

export function AdminPanel() {
  const [state, setState] = useState<"loading" | "login" | "ready">("loading");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<AdminListing[]>([]);
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [tab, setTab] = useState<"admin" | "users">("admin");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/listings", { cache: "no-store" });
    if (response.status === 401) {
      setState("login");
      return;
    }
    const data = await response.json();
    if (data.error) setError(data.error);
    setItems(data.listings || []);
    setState("ready");
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function submitLogin(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось войти");
      setPassword("");
      await load();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Не удалось войти");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setItems([]);
    setState("login");
  }

  async function remove(id: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/listings?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось удалить");
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Не удалось удалить");
    } finally {
      setBusy(false);
      setConfirmId(null);
    }
  }

  const visible = useMemo(() => {
    const q = query.replace(/\s/g, "").toLowerCase();
    const inTab = items.filter((item) => (tab === "admin" ? isAdminOwned(item) : !isAdminOwned(item)));
    if (!q) return inTab;
    return inTab.filter((item) => `${item.phone}${item.title}${ownerLabel(item)}`.replace(/\s/g, "").toLowerCase().includes(q));
  }, [items, query, tab]);
  const adminCount = items.filter(isAdminOwned).length;

  if (state === "loading") return <main className="admin-shell"><div className="admin-card">Загрузка…</div></main>;

  if (state === "login") {
    return (
      <main className="admin-shell">
        <form className="admin-card admin-login" onSubmit={submitLogin}>
          <div className="modal-kicker">НомераПлюс</div>
          <h2>Вход в админку</h2>
          <label className="field-group"><span>Логин</span><input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" required /></label>
          <label className="field-group"><span>Пароль</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button full" type="submit" disabled={busy}>{busy ? "Входим…" : "Войти"}</button>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <div className="admin-card">
        <div className="admin-head">
          <div><div className="modal-kicker">Админка</div><h2>Объявления · {items.length}</h2></div>
          <button className="admin-icon" type="button" onClick={logout} aria-label="Выйти"><LogOut size={18} /></button>
        </div>
        <div className="category-row admin-tabs">
          <button type="button" className={tab === "admin" ? "active" : ""} onClick={() => setTab("admin")}>Админ / канал · {adminCount}</button>
          <button type="button" className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}>Пользователи · {items.length - adminCount}</button>
        </div>
        {adding ? (
          <EditForm onCancel={() => setAdding(false)} onSaved={(saved) => { setItems((current) => [saved, ...current]); setAdding(false); setTab("admin"); }} />
        ) : (
          <button type="button" className="primary-button full admin-add" onClick={() => setAdding(true)}><Plus size={18} /> Добавить номер</button>
        )}
        <div className="search-box admin-search"><Search size={18} /><input placeholder="Поиск по номеру, описанию, продавцу" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        {error && <div className="form-error">{error}</div>}
        {visible.length === 0 && <div className="my-listings-empty">Ничего не найдено.</div>}
        {visible.map((item) => editId === item.id ? (
          <EditForm key={item.id} item={item} onCancel={() => setEditId(null)} onSaved={(saved) => { setItems((current) => current.map((row) => (row.id === saved.id ? saved : row))); setEditId(null); }} />
        ) : (
          <div className="my-listing" key={item.id}>
            <div className="my-listing-info">
              <b>{item.phone}</b>
              <small>{item.operator} · {formatPrice(item.price)} · {item.category}</small>
              <small>{ownerLabel(item)} · {new Date(item.created_at).toLocaleDateString("ru-RU")}</small>
            </div>
            {confirmId === item.id ? (
              <div className="my-listing-actions">
                <button type="button" className="my-listing-cancel" onClick={() => setConfirmId(null)} disabled={busy}>Отмена</button>
                <button type="button" className="my-listing-delete confirm" onClick={() => remove(item.id)} disabled={busy}>Удалить</button>
              </div>
            ) : (
              <div className="my-listing-actions">
                <button type="button" className="my-listing-edit" onClick={() => { setEditId(item.id); setConfirmId(null); }} aria-label={`Изменить ${item.phone}`}><Pencil size={17} /></button>
                <button type="button" className="my-listing-delete" onClick={() => setConfirmId(item.id)} aria-label={`Удалить ${item.phone}`}><Trash2 size={17} /></button>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
