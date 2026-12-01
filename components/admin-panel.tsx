"use client";

import { LogOut, Search, Trash2 } from "lucide-react";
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
    if (!q) return items;
    return items.filter((item) => `${item.phone}${item.title}${ownerLabel(item)}`.replace(/\s/g, "").toLowerCase().includes(q));
  }, [items, query]);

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
        <div className="search-box admin-search"><Search size={18} /><input placeholder="Поиск по номеру, описанию, продавцу" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        {error && <div className="form-error">{error}</div>}
        {visible.length === 0 && <div className="my-listings-empty">Ничего не найдено.</div>}
        {visible.map((item) => (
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
              <button type="button" className="my-listing-delete" onClick={() => setConfirmId(item.id)} aria-label={`Удалить ${item.phone}`}><Trash2 size={17} /></button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
