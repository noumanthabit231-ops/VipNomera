"use client";

import {
  BadgeCheck,
  ChevronDown,
  Crown,
  Heart,
  Home,
  Menu,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Pencil,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { informationLinks, legalPublication } from "@/lib/company";
import { VIP_PRICE, listingFee, formatPrice } from "@/lib/pricing";
import type { Listing, Operator, SessionUser } from "@/lib/types";

const operators: Operator[] = ["Beeline", "Tele2", "ALTEL", "activ", "Kcell"];
const categories = ["Все", "Обычные", "Красивые", "Бизнес"] as const;

const operatorClass: Record<Operator, string> = {
  Beeline: "beeline",
  Tele2: "tele2",
  ALTEL: "altel",
  activ: "activ",
  Kcell: "kcell",
};

function Modal({ children, onClose, className = "" }: { children: React.ReactNode; onClose: () => void; className?: string }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-sheet ${className}`} role="dialog" aria-modal="true">
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Закрыть">
          <X size={20} />
        </button>
        {children}
      </section>
    </div>
  );
}

const PENDING_LOGIN_KEY = "nomeraplus_pending_login";
type PendingLogin = { nonce: string; url: string; forListing: boolean; createdAt: number };

function readPendingLogin(): PendingLogin | null {
  try {
    const value = JSON.parse(localStorage.getItem(PENDING_LOGIN_KEY) || "null") as PendingLogin | null;
    if (!value?.nonce || Date.now() - value.createdAt > 10 * 60 * 1000) return null;
    return value;
  } catch {
    return null;
  }
}

function writePendingLogin(value: PendingLogin | null) {
  try {
    if (value) localStorage.setItem(PENDING_LOGIN_KEY, JSON.stringify(value));
    else localStorage.removeItem(PENDING_LOGIN_KEY);
  } catch {}
}

function TelegramLogin({ pending, onStarted, onReset, forListing = false }: {
  pending: PendingLogin | null;
  onStarted: (login: PendingLogin) => void;
  onReset: () => void;
  forListing?: boolean;
}) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function startLogin() {
    if (phone.length !== 10) {
      setError("Введите 10 цифр номера после +7");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось начать вход");
      onStarted({ nonce: data.nonce, url: data.url, forListing, createdAt: Date.now() });
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Не удалось начать вход");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="modal-kicker">{forListing ? "Новое объявление · шаг 1 из 2" : "Без паролей и SMS"}</div>
      <h2>Войти через Telegram</h2>
      {pending ? (
        <>
          <p className="modal-lead">Откройте бота, нажмите «Start», затем «Подтвердить номер». Потом просто вернитесь сюда — вход завершится сам.</p>
          <a className="telegram-login-button" href={pending.url} target="_top" rel="noopener">
            <span>✈</span>
            Открыть Telegram
          </a>
          <button className="secondary-button full" type="button" style={{ marginTop: 10 }} onClick={onReset}>Указать другой номер</button>
        </>
      ) : (
        <>
          <p className="modal-lead">
            {forListing
              ? "Сначала подтвердите аккаунт — это защищает площадку от спама. Затем сразу откроется форма объявления."
              : "Подтвердите аккаунт один раз — вход сохранится на этом устройстве."}
          </p>
          <label className="field-label" htmlFor="auth-phone">Ваш номер для связи</label>
          <div className="phone-input">
            <span>+7</span>
            <input
              id="auth-phone"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              placeholder="777 123 45 67"
              value={phone}
              onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
            />
          </div>
          <p className="field-hint">Этот номер увидит покупатель после отклика.</p>
          <button className="telegram-login-button" type="button" onClick={startLogin} disabled={loading || phone.length !== 10}>
            <span>✈</span>
            {loading ? "Готовим вход…" : "Продолжить"}
          </button>
        </>
      )}
      {error && <div className="form-error">{error}</div>}
      <p className="legal-form-links">Как используются данные: <Link href="/privacy" target="_blank" rel="noopener noreferrer">политика конфиденциальности ↗</Link>. <Link href="/contacts" target="_blank" rel="noopener noreferrer">Связаться с поддержкой ↗</Link></p>
      <div className="trust-row"><BadgeCheck size={17} /> Мы не публикуем ваш Telegram и не отправляем спам.</div>
    </>
  );
}

function phoneDigits(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits.slice(-10);
}

function SubmitListing({ user, onCreated, onNeedAuth, onClose, initial }: {
  user: SessionUser | null;
  onCreated: (listing: Listing) => void;
  onNeedAuth: () => void;
  onClose: () => void;
  initial?: Listing | null;
}) {
  const editing = Boolean(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const priceValue = Number(price) || 0;
  const fee = priceValue >= 1000 ? listingFee(priceValue) : 0;
  // Raising the price in edit mode costs the difference in the 1% placement fee.
  const extraFee = editing && initial && priceValue > initial.price ? listingFee(priceValue) - listingFee(initial.price) : 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return onNeedAuth();
    if (priceValue < 1000) {
      setError("Минимальная цена — 1 000 ₸");
      return;
    }
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(editing ? `/api/listings?id=${encodeURIComponent(initial!.id)}` : "/api/listings", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), price: priceValue }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (editing ? "Не удалось сохранить изменения" : "Не удалось опубликовать"));
      onCreated(data.listing);
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Не удалось опубликовать");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="modal-kicker">{editing ? "Редактирование" : "Новое объявление"}</div>
      <h2>{editing ? "Изменить объявление" : "Продайте красивый номер"}</h2>
      <p className="modal-lead">{editing ? "Поменяйте нужные поля и сохраните." : "Заполнение занимает меньше минуты."}</p>
      <div className="form-grid">
        <label className="field-group field-wide">
          <span>Номер</span>
          <div className="phone-input">
            <b>+7</b>
            <input name="phone" inputMode="numeric" maxLength={10} required placeholder="777 123 45 67" defaultValue={initial ? phoneDigits(initial.phone) : undefined} />
          </div>
        </label>
        <label className="field-group">
          <span>Оператор</span>
          <select name="operator" defaultValue={initial?.operator ?? "Beeline"}>
            {operators.map((operator) => <option key={operator}>{operator}</option>)}
          </select>
        </label>
        <label className="field-group">
          <span>Категория</span>
          <select name="category" defaultValue={initial?.category ?? "Красивые"}>
            {categories.slice(1).map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="field-group field-wide">
          <span>Короткое описание</span>
          <input name="title" maxLength={80} required placeholder="Например: легко запоминается" defaultValue={initial?.title} />
        </label>
        <label className="field-group field-wide">
          <span>Цена, ₸</span>
          <input name="price" type="text" inputMode="numeric" autoComplete="off" required placeholder="150 000" value={price ? new Intl.NumberFormat("ru-RU").format(Number(price)).replace(/\u00a0/g, " ") : ""} onChange={(event) => setPrice(event.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12))} />
        </label>
      </div>
      {editing && extraFee > 0 && (
        <div className="fee-box">
          <span>Доплата за повышение цены — 1% от разницы</span>
          <b>{formatPrice(extraFee)}</b>
        </div>
      )}
      {!editing && (
        <div className="fee-box">
          <span>Размещение — 1% от цены номера</span>
          <b>{fee ? formatPrice(fee) : "—"}</b>
        </div>
      )}
      {user && <div className="signed-in-as"><BadgeCheck size={18} /> Публикуете как {user.firstName}</div>}
      <p className="legal-form-links">Условия размещения: <Link href="/offer" target="_blank" rel="noopener noreferrer">публичная оферта ↗</Link>. <Link href="/privacy" target="_blank" rel="noopener noreferrer">Обработка данных ↗</Link></p>
      {error && <div className="form-error">{error}</div>}
      <button className="primary-button full" type="submit" disabled={loading || !user}>
        {editing ? (loading ? "Сохраняем…" : extraFee > 0 ? `Сохранить и доплатить ${formatPrice(extraFee)}` : "Сохранить изменения") : loading ? "Публикуем…" : fee ? `Опубликовать за ${formatPrice(fee)}` : "Опубликовать"}
      </button>
    </form>
  );
}

function MyListings({ onDeleted, onEdit }: { onDeleted: (id: string) => void; onEdit: (listing: Listing) => void }) {
  const [items, setItems] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/listings?mine=1", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (data.error) setError(data.error);
        setItems(data.listings || []);
      })
      .catch(() => { setError("Не удалось загрузить объявления"); setItems([]); });
  }, []);

  async function remove(id: string) {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch(`/api/listings?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось удалить объявление");
      setItems((current) => (current || []).filter((item) => item.id !== id));
      onDeleted(id);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Не удалось удалить объявление");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  return (
    <div className="my-listings">
      <div className="my-listings-head">Мои объявления{items ? ` · ${items.length}` : ""}</div>
      {items === null && <div className="my-listings-empty">Загружаем…</div>}
      {items?.length === 0 && !error && <div className="my-listings-empty">Вы ещё ничего не подавали.</div>}
      {items?.map((item) => (
        <div className="my-listing" key={item.id}>
          <div className="my-listing-info">
            <b>{item.phone}</b>
            <small>{item.operator} · {formatPrice(item.price)}</small>
          </div>
          {confirmId === item.id ? (
            <div className="my-listing-actions">
              <button type="button" className="my-listing-cancel" onClick={() => setConfirmId(null)} disabled={busyId === item.id}>Отмена</button>
              <button type="button" className="my-listing-delete confirm" onClick={() => remove(item.id)} disabled={busyId === item.id}>
                {busyId === item.id ? "Удаляем…" : "Удалить"}
              </button>
            </div>
          ) : (
            <div className="my-listing-actions">
              <button type="button" className="my-listing-edit" onClick={() => onEdit(item)} aria-label={`Изменить ${item.phone}`}>
                <Pencil size={17} />
              </button>
              <button type="button" className="my-listing-delete" onClick={() => setConfirmId(item.id)} aria-label={`Удалить ${item.phone}`}>
                <Trash2 size={17} />
              </button>
            </div>
          )}
        </div>
      ))}
      {error && <div className="form-error">{error}</div>}
    </div>
  );
}

export function Marketplace() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("Все");
  const [operator, setOperator] = useState<"Все" | Operator>("Все");
  const [sort, setSort] = useState("popular");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<SessionUser | null>(null);
  const [modal, setModal] = useState<"auth" | "submit" | "edit" | "profile" | "filters" | "vip" | "menu" | null>(null);
  const [toast, setToast] = useState("");
  const [returnToSubmit, setReturnToSubmit] = useState(false);
  const [pendingLogin, setPendingLogin] = useState<PendingLogin | null>(null);
  const [editListing, setEditListing] = useState<Listing | null>(null);

  const loadListings = useCallback(async () => {
    try {
      const response = await fetch("/api/listings");
      const data = await response.json();
      setListings(data.listings || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
    fetch("/api/auth/me").then((response) => response.json()).then((data) => setUser(data.user)).catch(() => undefined);
    try {
      const saved = JSON.parse(localStorage.getItem("nomeraplus_favorites") || "[]") as string[];
      setFavorites(new Set(saved));
    } catch {}
  }, [loadListings]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleListings = useMemo(() => {
    const normalizedQuery = query.replace(/\s/g, "").toLowerCase();
    const result = listings.filter((listing) => {
      const searchable = `${listing.phone}${listing.title}`.replace(/\s/g, "").toLowerCase();
      return searchable.includes(normalizedQuery)
        && (category === "Все" || listing.category === category)
        && (operator === "Все" || listing.operator === operator);
    });
    return [...result].sort((a, b) => sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : Number(Boolean(b.promoted)) - Number(Boolean(a.promoted)));
  }, [category, listings, operator, query, sort]);

  function toggleFavorite(id: string) {
    setFavorites((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      localStorage.setItem("nomeraplus_favorites", JSON.stringify([...next]));
      return next;
    });
  }

  function openSubmit() {
    if (!user) return needAuth();
    setModal("submit");
  }

  function needAuth() {
    setReturnToSubmit(true);
    setModal("auth");
  }

  const completeAuth = useCallback((nextUser: SessionUser, openListing: boolean) => {
    setUser(nextUser);
    setPendingLogin(null);
    writePendingLogin(null);
    setReturnToSubmit(false);
    setToast(`Добро пожаловать, ${nextUser.firstName}!`);
    setModal(openListing ? "submit" : null);
  }, []);

  function startPendingLogin(login: PendingLogin) {
    setPendingLogin(login);
    writePendingLogin(login);
  }

  function resetPendingLogin() {
    setPendingLogin(null);
    writePendingLogin(null);
  }

  // Resume a login started earlier (this tab was reloaded) or arriving from the bot's "return" link.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromBot = params.get("login");
    if (fromBot) {
      // Telegram on iOS opens links in its own in-app browser (no "Safari/" token in the UA).
      // Hand the same login link over to real Safari so the session lands there.
      const ua = navigator.userAgent;
      const isIOS = /iPhone|iPad|iPod/.test(ua);
      const inAppBrowser = isIOS && (!/Safari\//.test(ua) || /Telegram/i.test(ua)) && !/CriOS|FxiOS|EdgiOS/.test(ua);
      if (inAppBrowser && !params.has("noredirect")) {
        window.location.href = `x-safari-https://${window.location.host}${window.location.pathname}?login=${encodeURIComponent(fromBot)}&noredirect=1`;
      }
      params.delete("noredirect");
      params.delete("login");
      const query = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }
    const saved = readPendingLogin();
    if (fromBot) {
      setPendingLogin({ nonce: fromBot, url: "", forListing: saved?.nonce === fromBot ? saved.forListing : false, createdAt: Date.now() });
    } else if (saved) {
      setPendingLogin(saved);
    }
  }, []);

  // Poll until the bot confirms; check immediately whenever the person returns to this tab.
  useEffect(() => {
    if (!pendingLogin) return;
    let active = true;
    const check = async () => {
      try {
        const response = await fetch(`/api/auth/status?nonce=${encodeURIComponent(pendingLogin.nonce)}`, { cache: "no-store" });
        const data = await response.json();
        if (!active) return;
        if (data.status === "confirmed" && data.user) {
          completeAuth(data.user, pendingLogin.forListing);
        } else if (data.status === "expired") {
          setPendingLogin(null);
          writePendingLogin(null);
        }
      } catch {
        // Keep polling through brief network interruptions.
      }
    };
    check();
    const interval = window.setInterval(check, 1600);
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("pageshow", onVisible);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, [pendingLogin, completeAuth]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setModal(null);
    setToast("Вы вышли из профиля");
  }

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="app-frame">
        <header className="topbar">
          <button className="brand" type="button" aria-label="НомераПлюс — на главную">
            <span className="brand-mark"><Phone size={23} fill="currentColor" /></span>
            <span><b>НомераПлюс</b><small>Красивые номера Казахстана</small></span>
          </button>
          <button className="icon-button menu-button" type="button" onClick={() => setModal("menu")} aria-label="Открыть меню"><Menu /></button>
        </header>

        <section className="hero-card">
          <div className="hero-copy">
            <span className="hero-icon"><Crown size={25} /></span>
            <h1>VIP-канал</h1>
            <p>Редкие номера появляются здесь раньше всех.</p>
            <button type="button" onClick={() => setModal("vip")}>Подробнее <span>→</span></button>
          </div>
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-number"><Sparkles size={18} /> +7 777 777 77 77</div>
        </section>

        <section className="quick-actions">
          <button className="quick-action primary" type="button" onClick={openSubmit}>
            <span className="action-icon"><Plus size={22} /></span>
            <span><b>Подать объявление</b><small>Продать свой номер</small></span>
          </button>
          <button className="quick-action vip" type="button" onClick={() => setModal("vip")}>
            <span className="action-icon"><Crown size={21} /></span>
            <span><b>Купить VIP</b><small>{formatPrice(VIP_PRICE)} · {legalPublication.vipDuration}</small></span>
          </button>
        </section>

        <section className="search-section">
          <div className="search-box">
            <Search size={21} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Введите номер или комбинацию, например 777" aria-label="Поиск номера" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Очистить поиск"><X size={17} /></button>}
          </div>
          <button className="filter-button" type="button" onClick={() => setModal("filters")} aria-label="Расширенные фильтры"><SlidersHorizontal size={21} /></button>
        </section>

        <section className="filters" aria-label="Фильтры">
          <div className="category-row">
            {categories.map((item) => <button key={item} className={category === item ? "active" : ""} type="button" onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="select-row">
            <label><span>Оператор:</span><select value={operator} onChange={(event) => setOperator(event.target.value as "Все" | Operator)}><option>Все</option>{operators.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
            <label><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Сортировка"><option value="popular">Популярные</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option></select><ChevronDown size={14} /></label>
          </div>
        </section>

        <div className="results-head"><span>{visibleListings.length} номеров</span><small>Проверенные продавцы</small></div>
        <section className="listings" aria-live="polite">
          {loading ? Array.from({ length: 5 }).map((_, index) => <div className="listing-card skeleton" key={index} />) : visibleListings.length ? visibleListings.map((listing) => (
            <article className={`listing-card ${listing.promoted ? "promoted" : ""}`} key={listing.id}>
              <div className="listing-main">
                <div className="number-row"><h3>{listing.phone}</h3>{listing.promoted && <span className="ad-label">VIP</span>}</div>
                <p>{listing.title}</p>
                <div className="listing-meta">
                  <span className={`operator ${operatorClass[listing.operator]}`}><i />{listing.operator}</span>
                  <span className={`source-badge ${listing.source === "user" ? "user" : "site"}`}>
                    {listing.source === "user" ? "От пользователя" : "От сайта"}
                  </span>
                </div>
              </div>
              <div className="listing-actions">
                <button className={`favorite ${favorites.has(listing.id) ? "selected" : ""}`} type="button" onClick={() => toggleFavorite(listing.id)} aria-label="Добавить в избранное"><Heart size={20} fill={favorites.has(listing.id) ? "currentColor" : "none"} /></button>
                <strong className="price">{formatPrice(listing.price)}</strong>
                <button className="buy-button" type="button" onClick={() => setToast("Заявка отправлена продавцу")}><ShoppingBag size={17} /> Купить</button>
              </div>
            </article>
          )) : (
            <div className="empty-state"><Search size={26} /><h3>Таких номеров пока нет</h3><p>Измените комбинацию или сбросьте фильтры.</p><button type="button" onClick={() => { setQuery(""); setCategory("Все"); setOperator("Все"); }}>Сбросить фильтры</button></div>
          )}
        </section>
      </div>

      {modal === "menu" && <Modal onClose={() => setModal(null)}><div className="modal-kicker">НомераПлюс</div><h2>Информация и поддержка</h2><nav className="information-menu" aria-label="Меню сайта">{informationLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}<span aria-hidden="true">→</span></Link>)}</nav><p className="legal-form-links">Язык сайта: русский. Все цены в тенге (KZT, ₸).</p></Modal>}

      <nav className="bottom-nav" aria-label="Основная навигация">
        <button className="active" type="button"><Home size={22} fill="currentColor" /><span>Главная</span></button>
        <button className="publish-nav" type="button" onClick={openSubmit}><span><Plus size={28} /></span><small>Подать</small></button>
        <button type="button" onClick={() => setModal("vip")}><Crown size={23} /><span>VIP-канал</span></button>
        <button type="button" onClick={() => setModal(user ? "profile" : "auth")}><UserRound size={22} fill={user ? "currentColor" : "none"} /><span>Профиль</span></button>
      </nav>

      {modal === "auth" && <Modal onClose={() => { setModal(null); setReturnToSubmit(false); }}><TelegramLogin forListing={pendingLogin?.forListing ?? returnToSubmit} pending={pendingLogin?.url ? pendingLogin : null} onStarted={startPendingLogin} onReset={resetPendingLogin} /></Modal>}
      {modal === "submit" && <Modal onClose={() => setModal(null)} className="submit-modal"><SubmitListing user={user} onNeedAuth={needAuth} onClose={() => setModal(null)} onCreated={(listing) => { setListings((items) => [listing, ...items]); setToast("Объявление опубликовано"); }} /></Modal>}
      {modal === "edit" && editListing && <Modal onClose={() => { setModal("profile"); setEditListing(null); }} className="submit-modal"><SubmitListing user={user} initial={editListing} onNeedAuth={needAuth} onClose={() => { setModal("profile"); setEditListing(null); }} onCreated={(listing) => { setListings((items) => items.map((item) => item.id === listing.id ? { ...item, ...listing } : item)); setToast("Изменения сохранены"); }} /></Modal>}
      {modal === "profile" && user && <Modal onClose={() => setModal(null)}><div className="profile-card"><div className="profile-avatar">{user.photoUrl ? <img src={user.photoUrl} alt="" /> : user.firstName.slice(0, 1)}</div><div><div className="modal-kicker">Ваш профиль</div><h2>{user.firstName}</h2><p>{user.username ? `@${user.username}` : "Аккаунт Telegram подтверждён"}</p></div></div><div className="profile-status"><BadgeCheck size={20} /> Telegram подтверждён</div><MyListings onEdit={(listing) => { setEditListing(listing); setModal("edit"); }} onDeleted={(id) => { setListings((items) => items.filter((item) => item.id !== id)); setToast("Объявление удалено"); }} /><button className="secondary-button full" type="button" onClick={logout}>Выйти из профиля</button></Modal>}
      {modal === "vip" && <Modal onClose={() => setModal(null)}>
        <div className="modal-kicker">VIP-доступ</div>
        <h2>VIP-канал</h2>
        <p className="modal-lead">Редкие и красивые номера попадают сюда раньше, чем в общий каталог.</p>
        <ul className="vip-perks">
          <li><BadgeCheck size={17} /> Ранний доступ к новым редким номерам</li>
          <li><BadgeCheck size={17} /> Уведомления о свежих номерах в Telegram</li>
          <li><BadgeCheck size={17} /> Значок VIP в профиле</li>
        </ul>
        <div className="fee-box vip"><span>Стоимость доступа · {legalPublication.vipDuration}</span><b>{formatPrice(VIP_PRICE)}</b></div>
        <p className="legal-form-links">Перед заказом ознакомьтесь с <Link href="/offer" target="_blank" rel="noopener noreferrer">публичной офертой ↗</Link>. Вопросы об услуге и возврате: <Link href="/contacts" target="_blank" rel="noopener noreferrer">поддержка ↗</Link>.</p>
        <button className="primary-button full" type="button" onClick={() => { if (!user) { setModal("auth"); return; } setToast("Оплата скоро будет доступна"); }}>
          Купить VIP за {formatPrice(VIP_PRICE)}
        </button>
      </Modal>}
      {modal === "filters" && <Modal onClose={() => setModal(null)}><div className="modal-kicker">Настройте выдачу</div><h2>Фильтры</h2><div className="filter-modal-grid"><label className="field-group"><span>Оператор</span><select value={operator} onChange={(event) => setOperator(event.target.value as "Все" | Operator)}><option>Все</option>{operators.map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-group"><span>Сортировка</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="popular">Популярные</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option></select></label></div><button className="primary-button full" type="button" onClick={() => setModal(null)}>Показать {visibleListings.length} номеров</button></Modal>}
      {toast && <div className="toast"><Star size={18} fill="currentColor" /> {toast}</div>}
    </main>
  );
}
