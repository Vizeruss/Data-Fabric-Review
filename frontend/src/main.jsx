import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as yaml from "js-yaml";
import "../styles.css";
import postgresMetadataSql from "./postgres.sql?raw";
import sqliteMetadataSql from "./sqlite.sql?raw";
import GenerationRules from "./GenerationRules";
import OnboardingWizard from "./OnboardingWizard";
import YamlHelp from "./YamlHelp";

const CHAT_ENABLED = true;

let csrfToken;
let initialSession;

async function api(path, body, method = body === undefined ? "GET" : "POST") {
  const headers = {};
  if (method !== "GET") {
    if (!csrfToken) await api("auth/me/");
    headers["Content-Type"] = "application/json";
    headers["X-CSRFToken"] = csrfToken;
  }
  const response = await fetch("/api/" + path, {
    method, headers, credentials: "same-origin", body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403 || response.status === 401) {
      csrfToken = null;
      window.dispatchEvent(new Event("session-expired"));
    }
    const first = Object.values(result.errors || {}).flat()[0];
    throw Object.assign(new Error(result.error || first?.message || ("HTTP " + response.status)), {status: response.status, item: result.item});
  }
  if (result.csrfToken) csrfToken = result.csrfToken;
  return result;
}

const translations = {
  ru: {
    mainNavigation: "Основная навигация",
    overview: "Обзор",
    history: "История",
    bookmarks: "Закладки",
    archive: "Архив",
    brandAlt: "Фабрика данных",
    language: "Язык интерфейса",
    features: "Возможности",
    howItWorks: "Как это работает",
    signIn: "Войти",
    register: "Регистрация",
    heroEyebrow: "ИНСТРУМЕНТ ДЛЯ РАБОТЫ С ДАННЫМИ",
    heroTitle: "Сложные данные —\nпростые решения",
    heroDescription: "Описывайте структуру словами, импортируйте PostgreSQL и получайте готовую схему для работы.",
    getStarted: "Начать работу",
    seeFeatures: "Возможности сервиса",
    featureTitle: "Всё необходимое для работы со схемами",
    featureGeneration: "Генерация схем",
    featureGenerationDescription: "Опишите задачу обычным языком — получите структурированную YAML-схему.",
    featureImport: "Импорт PostgreSQL",
    featureImportDescription: "Перенесите структуру базы данных за пару шагов и продолжайте работу.",
    featureExport: "Удобный экспорт",
    featureExportDescription: "Сохраняйте результат и делитесь им в привычном формате.",
    heroVisualLabel: "Ваша схема данных",
    heroVisualStatus: "Структура готова",
    registerTitle: "Создайте аккаунт",
    signInTitle: "С возвращением",
    authDescription: "Начните работать со схемами данных уже сегодня.",
    nameLabel: "Ваше имя",
    emailLabel: "Электронная почта",
    passwordLabel: "Пароль",
    namePlaceholder: "Как к вам обращаться",
    emailPlaceholder: "name@example.com",
    passwordPlaceholder: "Не менее 8 символов",
    submitRegister: "Зарегистрироваться",
    submitSignIn: "Войти",
    switchToSignIn: "Уже есть аккаунт?",
    switchToRegister: "Нет аккаунта?",
    registrationUnavailable: "Форма пока не подключена к сервису регистрации.",
    closeAuth: "Закрыть окно регистрации",
    openGenerator: "Открыть генератор",
    home: "На главную",
    headline: "Выполняй работу с нами - быстро и надежно!",
    promptPlaceholder: "Опишите схему, перетащите YAML или импортируйте из PostgreSQL",
    promptLabel: "Описание схемы",
    importButton: "Импортировать схему из PostgreSQL",
    attachFile: "Прикрепить файл",
    send: "Отправить",
    importTitle: "Импорт схемы",
    importDescription: "Выполните этот скрипт в вашей локальной СУБД и вставьте результат ниже",
    copySql: "Скопировать SQL",
    copied: "SQL скопирован",
    copyError: "Не удалось скопировать SQL. Проверьте доступ к буферу обмена.",
    queryPlaceholder: "Вставьте сюда результат запроса...",
    queryLabel: "Результат запроса",
    pasteResult: "Вставьте результат запроса.",
    analyze: "Анализировать схему",
    close: "Закрыть",
    closeModal: "Закрыть окно импорта",
    resultsTitle: "Результаты генерации",
    yamlTitle: "YAML-Редактор",
    saveSchema: "Сохранить схему",
    saved: "Схема сохранена",
    saveError: "Не удалось сохранить схему",
    savedButton: "Сохранено",
    yamlLabel: "YAML-редактор",
    resultsTabs: "Результаты",
    generatedTab: "Сгенерированный набор",
    validationTab: "Валидация",
    backHome: "На главный экран",
    tableRegion: "Таблица результатов, прокручиваемая по горизонтали",
    tableHeaders: ["Название", "Мастер-шаблон", "Тип", "Отрасль"],
    validationList: "Список ошибок валидации",
    errorRow: (rowNumber) => `№ ${rowNumber} строки с ошибкой`,
    showRow: "Показать данные строки",
    hideRow: "Скрыть данные строки",
    duplicateName: (rowNumber) => `Повторяющееся значение поля «Название» (строка ${rowNumber}).`,
    noErrors: "Ошибок не обнаружено.",
    download: "Скачать:",
  },
  en: {
    mainNavigation: "Main navigation",
    overview: "Overview",
    history: "History",
    bookmarks: "Bookmarks",
    archive: "Archive",
    brandAlt: "Data Factory",
    language: "Interface language",
    features: "Features",
    howItWorks: "How it works",
    signIn: "Sign in",
    register: "Sign up",
    heroEyebrow: "YOUR DATA WORKSPACE",
    heroTitle: "Complex data.\nClear decisions.",
    heroDescription: "Describe your structure, import PostgreSQL, and get a ready-to-use schema.",
    getStarted: "Get started",
    seeFeatures: "Explore features",
    featureTitle: "Everything you need to work with schemas",
    featureGeneration: "Schema generation",
    featureGenerationDescription: "Describe your task in plain language and get a structured YAML schema.",
    featureImport: "PostgreSQL import",
    featureImportDescription: "Bring in your database structure in just a few steps.",
    featureExport: "Easy export",
    featureExportDescription: "Save your results and share them in a familiar format.",
    heroVisualLabel: "Your data schema",
    heroVisualStatus: "Structure ready",
    registerTitle: "Create your account",
    signInTitle: "Welcome back",
    authDescription: "Start working with data schemas today.",
    nameLabel: "Your name",
    emailLabel: "Email address",
    passwordLabel: "Password",
    namePlaceholder: "How should we address you?",
    emailPlaceholder: "name@example.com",
    passwordPlaceholder: "At least 8 characters",
    submitRegister: "Create account",
    submitSignIn: "Sign in",
    switchToSignIn: "Already have an account?",
    switchToRegister: "New here?",
    registrationUnavailable: "Registration is not connected yet.",
    closeAuth: "Close registration dialog",
    openGenerator: "Open generator",
    home: "Back to home",
    headline: "Get things done with us — quickly and reliably!",
    promptPlaceholder: "Describe a schema, drop a YAML file, or import from PostgreSQL",
    promptLabel: "Schema description",
    importButton: "Import schema",
    attachFile: "Attach file",
    send: "Send",
    importTitle: "Import schema",
    importDescription: "Run this script in your local database and paste the result below",
    copySql: "Copy SQL",
    copied: "SQL copied",
    copyError: "Could not copy SQL. Check clipboard access.",
    queryPlaceholder: "Paste the query result here...",
    queryLabel: "Query result",
    pasteResult: "Paste the query result first.",
    analyze: "Analyze schema",
    close: "Close",
    closeModal: "Close import dialog",
    resultsTitle: "Generation results",
    yamlTitle: "YAML Editor",
    saveSchema: "Save schema",
    saved: "Schema saved",
    saveError: "Could not save schema",
    savedButton: "Saved",
    yamlLabel: "YAML editor",
    resultsTabs: "Results",
    generatedTab: "Generated dataset",
    validationTab: "Validation",
    backHome: "Back to home",
    tableRegion: "Results table, scroll horizontally",
    tableHeaders: ["Name", "Master Template", "Type", "Industry"],
    validationList: "Validation error list",
    errorRow: (rowNumber) => `Error in row ${rowNumber}`,
    showRow: "Show row data",
    hideRow: "Hide row data",
    duplicateName: (rowNumber) => `Duplicate value in Name (row ${rowNumber}).`,
    noErrors: "No errors found.",
    download: "Download:",
  },
};

function LanguageSwitcher({ language, onLanguageChange, label }) {
  return (
    <div className="language-switcher" role="group" aria-label={label}>
      {["ru", "en"].map((option) => (
        <button
          className={`language-switch-button ${language === option ? "is-active" : ""}`}
          type="button"
          key={option}
          aria-pressed={language === option}
          onClick={() => onLanguageChange(option)}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function SidebarBrand() {
  return (
    <div className="brand-mark--sidebar">
      <img className="sidebar-brand-image" src="/datafabrick-mark.png" alt="Фабрика данных" />
    </div>
  );
}

function Sidebar({ t, navigate, language, active = "overview" }) {
  const ru = language === "ru";
  const items = [
    ["overview", ru ? "Все записи" : "All entries", "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
    ["history", ru ? "Недавние" : "Recent", "M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5 M3.5 4v4.5H8"],
    ["bookmarks", ru ? "Избранное" : "Favorites", "M6 3.5h12v17l-6-4-6 4z"],
    ["archive", ru ? "Рабочая область" : "Workspace", "M3.5 7h17v12h-17z M3.5 7V4.5h17V7M9 11h6"],
  ];
  return (
    <aside className="sidebar" aria-label={t.mainNavigation}>
      <nav className="sidebar-menu">
        {items.map(([key, label, path]) => (
          <button className={`sidebar-item ${active === key ? "sidebar-item-active" : ""}`} type="button" onClick={() => navigate(key)} aria-label={label} key={key}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}></path></svg>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <button className="sidebar-collapse" type="button" aria-label="Collapse sidebar">‹</button>
    </aside>
  );
}

function SidebarPage({ section, language, onOpenWorkspace, onOpenRecord }) {
  const ru = language === "ru";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const titles = {
    overview: ru ? "Все записи" : "All entries",
    history: ru ? "Недавние" : "Recent",
    bookmarks: ru ? "Избранное" : "Favorites",
    archive: ru ? "Рабочая область" : "Workspace",
  };
  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const apiSection = section === "overview" ? "history" : section;
      const data = await api("jobs/?section=" + apiSection);
      setItems(data.items || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, [section]);

  async function toggle(item, key) {
    if (key === "archived" && !item.archived && !window.confirm(ru ? "Переместить запись в архив?" : "Move this record to archive?")) return;
    await api("jobs/" + item.id + "/", {[key]: !item[key]}, "PATCH");
    await refresh();
  }
  const visibleItems = items.filter(item =>
    (item.title || item.id || "").toLowerCase().includes(query.toLowerCase())
  );
  return (
    <main className="sidebar-page">
      <div className="sidebar-page-heading">
        <div><p>DATA FABRIC</p><h1>{titles[section]}</h1></div>
        {section === "archive" && <button type="button" onClick={onOpenWorkspace}>{ru ? "Открыть генератор" : "Open generator"} →</button>}
      </div>
      {error && <div role="alert" className="sidebar-page-error">{error}</div>}
      {loading && <p role="status">{ru ? "Загрузка…" : "Loading…"}</p>}
      <label className="sidebar-page-search">
        <span>{ru ? "Поиск" : "Search"}</span>
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder={ru ? "Название записи…" : "Record name…"} />
      </label>
      <div className="sidebar-page-table">
        <div className="sidebar-page-row sidebar-page-row-head"><span>{ru ? "Название" : "Name"}</span><span>{ru ? "Статус" : "Status"}</span><span>{ru ? "Изменено" : "Updated"}</span></div>
        {!loading && !visibleItems.length && <div className="sidebar-page-empty">{query ? (ru ? "Ничего не найдено" : "No matches") : (ru ? "Записей нет" : "No entries")}</div>}
        {visibleItems.map(item => (
          <div className={`sidebar-page-record ${item.bookmarked ? "is-favorite" : ""} ${item.archived ? "is-archived" : ""}`} key={item.id}>
            <button type="button" className="sidebar-page-row" onClick={() => onOpenRecord(item)}>
              <span>{item.title || item.id}</span><span>{stateLabel(item, ru)}</span><span>{new Date(item.created).toLocaleString(language)}</span>
            </button>
            <div className="sidebar-record-actions">
              <button type="button" onClick={() => toggle(item, "bookmarked")}>{item.bookmarked ? (ru ? "Убрать из избранного" : "Remove favorite") : (ru ? "В избранное" : "Add favorite")}</button>
              <button type="button" onClick={() => toggle(item, "archived")}>{item.archived ? (ru ? "Восстановить" : "Restore") : (ru ? "В архив" : "Archive")}</button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

function HeaderBrand({ language, onLanguageChange, t }) {
  return (
    <>
      <header className="header">
        <img
          className="header-brand-image"
          src={language === "ru" ? "/datafabrick-logo-ru.png" : "/datafabrick-logo-en.png"}
          alt={t.brandAlt}
        />
      </header>
      <LanguageSwitcher language={language} onLanguageChange={onLanguageChange} label={t.language} />
    </>
  );
}

function RegistrationDialog({ initialMode, onClose, onSuccess, t }) {
  const dialogRef = useRef(null);
  const [mode, setMode] = useState(initialMode);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="auth-modal"
      aria-labelledby="auth-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <button className="auth-modal-close" type="button" aria-label={t.closeAuth} onClick={onClose}>
        ×
      </button>
      <div className="auth-modal-brand">
        <img src="/datafabrick-mark.png" alt="" />
      </div>
      <div className="auth-modal-tabs" role="tablist" aria-label={t.register}>
        {["register", "signIn"].map((item) => (
          <button
            key={item}
            className={`auth-tab ${mode === item ? "is-active" : ""}`}
            type="button"
            role="tab"
            aria-selected={mode === item}
            onClick={() => {
              setMode(item);
              setNotice("");
            }}
          >
            {t[item]}
          </button>
        ))}
      </div>
      <h2 id="auth-modal-title">{mode === "register" ? t.registerTitle : t.signInTitle}</h2>
      <p className="auth-modal-description">{t.authDescription}</p>
      <form
        className="auth-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          setPending(true);
          try {
            const data = Object.fromEntries(new FormData(event.currentTarget));
            const response = await api(mode === "register" ? "auth/register/" : "auth/login/", data);
            onSuccess(response.user);
          } catch (error) {
            setNotice(error.message);
          } finally { setPending(false); }
        }}
      >
        {mode === "register" && (
          <label className="auth-field">
            <span>{t.nameLabel}</span>
            <input autoComplete="name" name="name" placeholder={t.namePlaceholder} required />
          </label>
        )}
        <label className="auth-field">
          <span>{t.emailLabel}</span>
          <input autoComplete="email" name="email" placeholder={t.emailPlaceholder} required type="email" />
        </label>
        <label className="auth-field">
          <span>{t.passwordLabel}</span>
          <input
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            minLength="8"
            name="password"
            placeholder={t.passwordPlaceholder}
            required
            type="password"
          />
        </label>
        <button className="auth-submit" disabled={pending} type="submit">
          {mode === "register" ? t.submitRegister : t.submitSignIn}
        </button>
        <p className="auth-switch">
          {mode === "register" ? t.switchToSignIn : t.switchToRegister}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "register" ? "signIn" : "register");
              setNotice("");
            }}
          >
            {mode === "register" ? t.signIn : t.register}
          </button>
        </p>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
      </form>
    </dialog>
  );
}

function LandingPage({ user, onExit, language, onLanguageChange, onOpenAuth, onOpenGenerator, t }) {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <a className="landing-logo" href="#home" aria-label={t.brandAlt}>
          <img
            src={language === "ru" ? "/datafabrick-logo-ru.png" : "/datafabrick-logo-en.png"}
            alt={t.brandAlt}
          />
        </a>
        <nav className="landing-nav" aria-label={t.mainNavigation}>
          <a href="#features">{t.features}</a>
          <a href="#how-it-works">{t.howItWorks}</a>
        </nav>
        <div className="landing-header-actions">
          <LanguageSwitcher language={language} onLanguageChange={onLanguageChange} label={t.language} />
          <button className="landing-login" type="button" onClick={user ? onExit : () => onOpenAuth("signIn")}>
            {user ? (language === "ru" ? "Выйти" : "Sign out") : t.signIn}
          </button>
          <button className="landing-register" type="button" onClick={onOpenGenerator}>
            {t.openGenerator}
          </button>
        </div>
      </header>

      <section className="landing-hero" id="home">
        <div className="hero-network" aria-hidden="true">
          <svg viewBox="0 0 760 420" preserveAspectRatio="xMidYMid slice">
            <g className="network-lines">
              <path d="M22 68 142 154 230 31 342 118 456 44 578 127 738 43M22 68 72 260 142 154 194 365 342 118 378 340 456 44 518 283 578 127 690 354 738 43M72 260 194 365 278 231 378 340 518 283 690 354M142 154 278 231 342 118 518 283 578 127" />
            </g>
            <g className="network-points">
              <circle cx="22" cy="68" r="4" /><circle cx="142" cy="154" r="5" /><circle cx="230" cy="31" r="3" />
              <circle cx="342" cy="118" r="4" /><circle cx="456" cy="44" r="5" /><circle cx="578" cy="127" r="4" />
              <circle cx="738" cy="43" r="3" /><circle cx="72" cy="260" r="4" /><circle cx="194" cy="365" r="5" />
              <circle cx="278" cy="231" r="3" /><circle cx="378" cy="340" r="4" /><circle cx="518" cy="283" r="5" />
              <circle cx="690" cy="354" r="4" />
            </g>
          </svg>
        </div>
        <div className="hero-content" id="how-it-works">
          <p className="hero-eyebrow"><span />{t.heroEyebrow}</p>
          <h1>{t.heroTitle.split("\n").map((line) => <React.Fragment key={line}>{line}<br /></React.Fragment>)}</h1>
          <p className="hero-description">{t.heroDescription}</p>
          <div className="hero-actions">
            <button className="hero-primary" type="button" onClick={onOpenGenerator}>
              {t.getStarted}<span aria-hidden="true">↗</span>
            </button>
            <a className="hero-secondary" href="#features">{t.seeFeatures}<span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-proof">
            <span className="proof-icon" aria-hidden="true">✓</span>
            <span>{t.heroVisualStatus}</span>
            <span className="proof-divider" />
            <span>YAML · PostgreSQL</span>
          </div>
        </div>
        <div className="hero-visual" aria-label={t.heroVisualLabel}>
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="schema-window">
            <div className="schema-window-top">
              <span className="window-dots"><i /><i /><i /></span>
              <span>schema.yaml</span>
              <span className="window-live">●</span>
            </div>
            <div className="schema-body">
              <div className="schema-line"><span className="code-blue">database:</span> <span>analytics</span></div>
              <div className="schema-line"><span className="code-blue">tables:</span></div>
              <div className="schema-table">
                <span className="table-icon">▦</span>
                <span><b>customers</b><small>id · email · created_at</small></span>
                <span className="table-check">✓</span>
              </div>
              <div className="schema-connector" />
              <div className="schema-table">
                <span className="table-icon">▦</span>
                <span><b>orders</b><small>id · customer_id · total</small></span>
                <span className="table-check">✓</span>
              </div>
              <div className="schema-footer"><span /> {t.heroVisualStatus}</div>
            </div>
          </div>
          <div className="floating-chip chip-one"><span>↗</span> PostgreSQL</div>
          <div className="floating-chip chip-two"><span>✓</span> YAML</div>
        </div>
        <a className="hero-scroll" href="#features" aria-label={t.seeFeatures}><span /></a>
      </section>

      <section className="features-section" id="features">
        <div className="features-heading">
          <p className="section-eyebrow">{t.features}</p>
          <h2>{t.featureTitle}</h2>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon feature-icon-blue" aria-hidden="true">⌘</span>
            <h3>{t.featureGeneration}</h3>
            <p>{t.featureGenerationDescription}</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-violet" aria-hidden="true">↗</span>
            <h3>{t.featureImport}</h3>
            <p>{t.featureImportDescription}</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-teal" aria-hidden="true">⇩</span>
            <h3>{t.featureExport}</h3>
            <p>{t.featureExportDescription}</p>
          </article>
        </div>
        <div className="generator-cta">
          <span>{t.heroDescription}</span>
          <button type="button" onClick={onOpenGenerator}>{t.openGenerator}<span aria-hidden="true">↗</span></button>
        </div>
      </section>
      <footer className="landing-footer">
        <img src="/datafabrick-mark.png" alt="" />
        <span>{t.brandAlt}</span>
        <span>© 2026</span>
      </footer>
    </main>
  );
}

function SchemaImportModal({ onClose, onAnalyze, t }) {
  const dialogRef = useRef(null);
  const [engine, setEngine] = useState("postgres");
  const sql = engine === "sqlite" ? sqliteMetadataSql : postgresMetadataSql;
  const [queryResult, setQueryResult] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  const copySql = async () => {
    try {
      await navigator.clipboard.writeText(sql);
      setFeedback("copied");
    } catch {
      setFeedback("copyError");
    }
  };

  const analyzeSchema = async () => {
    if (!queryResult.trim()) {
      setFeedback("pasteResult");
      return;
    }
    try {
      const result = await api("schemas/" + engine + "/", {metadata: queryResult.trim()});
      onAnalyze(result);
    } catch (error) { setFeedback(error.message); }
  };

  return (
    <dialog
      ref={dialogRef}
      className="postgres-import-modal"
      aria-labelledby="postgres-import-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <button
        className="postgres-modal-close-icon"
        type="button"
        aria-label={t.closeModal}
        onClick={onClose}
      >
        ×
      </button>
      <h2 id="postgres-import-title">{t.importTitle} <select aria-label={t.importTitle} value={engine}
        onChange={e => { setEngine(e.target.value); setQueryResult(""); setFeedback(""); }}>
        <option value="postgres">PostgreSQL</option>
        <option value="sqlite">SQLite</option>
      </select></h2>
      <p className="postgres-modal-description">{t.importDescription}</p>
      <div className="postgres-sql-card">
        <pre>{sql}</pre>
        <button className="copy-sql-button" type="button" onClick={copySql}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="8" y="8" width="12" height="13" rx="2"></rect>
            <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"></path>
          </svg>
          {feedback === "copied" ? t.copied : t.copySql}
        </button>
      </div>
      <textarea
        className="postgres-result-input"
        aria-label={t.queryLabel}
        placeholder={t.queryPlaceholder}
        value={queryResult}
        onChange={(event) => {
          setQueryResult(event.target.value);
          setFeedback("");
        }}
      />
      {feedback && <span className="postgres-modal-feedback" role="status">{t[feedback] ?? feedback}</span>}
      <div className="postgres-modal-actions">
        <button className="analyze-schema-button" type="button" onClick={analyzeSchema}>
          {t.analyze}
        </button>
        <button className="close-import-button" type="button" onClick={onClose}>
          {t.close}
        </button>
      </div>
    </dialog>
  );
}

function stateLabel(item, ru) {
  const labels = ru
    ? {running: "В работе", queued: "В очереди", complete: "Готово", saved: "Схема", failed: "Ошибка", cancelled: "Отменено"}
    : {running: "Running", queued: "Queued", complete: "Complete", saved: "Schema", failed: "Failed", cancelled: "Cancelled"};
  const rows = item.total && ["queued", "running"].includes(item.state) ? " · " + item.done + " / " + item.total : "";
  return (labels[item.state] || "—") + rows;
}

function ResultTable({ record, section, items, onSelect, onToggle, t, language }) {
  const ru = language === "ru";
  const [page, setPage] = useState({});
  const pageSize = 100;
  const action = (label, run, item) => (
    <td tabIndex={0} role="button" onClick={run} title={label}
        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } }}>
      {label}
      {item && <strong className={"history-state " + item.state}>{stateLabel(item, ru)}</strong>}
    </td>
  );
  return (
    <div className="result-table-wrap" role="region" aria-label={t.tableRegion} tabIndex={0}
         style={{overflowY: "auto"}}>
      {section && (
        <table className="result-table">
          <thead><tr>{[t[section], ru ? "Дата" : "Date", t.bookmarks, t.archive].map((h,i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {!items.length && <tr><td colSpan={4}>{ru ? "Пока нет записей" : "No entries yet"}</td></tr>}
            {items.map(item => (
              <tr key={item.id}>
                {action(item.title, () => onSelect(item), item)}
                <td>{new Date(item.created).toLocaleString(language)}</td>
                {action(item.bookmarked ? (ru ? "Убрать" : "Remove") : (ru ? "Добавить" : "Add"),
                        () => onToggle(item, "bookmarked"))}
                {action(item.archived ? (ru ? "Восстановить" : "Restore") : (ru ? "В архив" : "Archive"),
                        () => onToggle(item, "archived"))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!section && Object.entries(record?.tables || {}).map(([name, table]) => {
        const currentPage = page[name] || 0;
        const pageCount = Math.max(1, Math.ceil(table.rows.length / pageSize));
        const rows = table.rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
        return (
          <div className="result-table-pagination" key={name}>
            <table className="result-table" style={{tableLayout:"auto"}}>
              <thead>
                <tr><th colSpan={table.columns.length}>{name} ({table.rows.length})</th></tr>
                <tr>{table.columns.map(header => <th key={header}>{header}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((row, i) => <tr key={i}>
                  {row.map((cell, j) => <td key={j} title={cell ?? "NULL"}>{cell ?? "NULL"}</td>)}
                </tr>)}
              </tbody>
            </table>
            {pageCount > 1 && <div className="table-page-actions" role="navigation" aria-label={ru ? "Страницы таблицы" : "Table pages"}>
              <button type="button" disabled={currentPage === 0} onClick={() => setPage(current => ({...current, [name]: currentPage - 1}))}>{ru ? "Назад" : "Back"}</button>
              <span>{currentPage + 1} / {pageCount}</span>
              <button type="button" disabled={currentPage >= pageCount - 1} onClick={() => setPage(current => ({...current, [name]: currentPage + 1}))}>{ru ? "Далее" : "Next"}</button>
            </div>}
          </div>
        );
      })}
    </div>
  );
}

function ResultsScreen({ initial, language, onLanguageChange, onBackHome, onRecord }) {
  const t = translations[language];
  const [importing, setImporting] = useState(false);
  const [record, setRecord] = useState(initial);
  const [section, setSection] = useState(initial.section);
  const [items, setItems] = useState(initial.items || []);
  const [yaml, setYaml] = useState(initial.yaml || "");
  const [saveStatus, setSaveStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const ru = language === "ru";
  const fresh = !section && record.generated && record.yaml === yaml;
  async function run(fn) {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (error) { window.alert(error.message); }
    finally { setBusy(false); }
  }
  function show(next) {
    setSection(null);
    setRecord(next);
    if (next.state === "running" || next.state === "queued") {
      setOffline(false);
      submitted.current = next.yaml;
      setJob(next);
    } else if (next.state === "failed" || next.state === "cancelled") {
      setJob(prev => ["queued", "running"].includes(prev?.state) ? prev : next);
    }
    setYaml(next.yaml);
    onRecord(next);
    setSaveStatus("");
  }
  const fileRef = useRef(null);
  function loadFile(file) {
    if (!file) return;
    run(async () => {
      if (file.size > 262144) throw new Error("YAML ≤ 256 KB");
      show({yaml: await file.text()});
    });
  }
  function browse(key) {
    if (!key) return setSection(null);
    run(async () => {
      setItems((await api("jobs/?section=" + key)).items);
      setSection(key);
    });
  }
  function saveSchema() {
    run(async () => {
      const saved = await api("schemas/", {yaml});
      if (!fresh) show(saved);
      setSaveStatus("saved");
    });
  }
  const [job, setJob] = useState(null);
  const [queueError, setQueueError] = useState("");
  const [offline, setOffline] = useState(false);
  const submitted = useRef(null);
  const active = job?.state === "queued" || job?.state === "running";
  const progressPath = id => "jobs/" + id + "/progress/";

  async function checkActive() {
    const data = await api("jobs/?section=active");
    if (!data.available) throw new Error("Очередь недоступна");
    return data.item;
  }

  useEffect(() => {
    if (active) return;
    let alive = true;
    async function refresh() {
      try {
        const item = await checkActive();
        if (!alive) return;
        setQueueError("");
        if (item) { setOffline(false); setJob(item); }
      } catch {
        if (alive) setQueueError(ru ? "Нет связи с очередью. Проверьте запуск serve.py и Redis." : "Queue unavailable. Check serve.py and Redis.");
      }
    }
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => { alive = false; clearInterval(timer); };
  }, [active, ru]);

  useEffect(() => {
    if (!section) return;
    let alive = true;
    const timer = setInterval(async () => {
      try {
        const data = await api("jobs/?section=" + section);
        if (alive) setItems(data.items);
      } catch { /* The active job has a separate connection indicator. */ }
    }, 4000);
    return () => { alive = false; clearInterval(timer); };
  }, [section]);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    let timer;
    async function poll() {
      try {
        const next = await api(progressPath(job.id));
        if (!alive) return;
        setOffline(false);
        if (next.generated && submitted.current === yaml && !section) {
          const result = await api("jobs/" + job.id + "/");
          if (!alive) return;
          show(result);
        }
        setJob(next);
        if (next.state !== "running" && next.state !== "queued") return;
      } catch (error) {
        if (!alive) return;
        if (error.status === 404) return setJob(null);
        setOffline(true);
      }
      timer = setTimeout(poll, 1200);
    }
    poll();
    return () => { alive = false; clearTimeout(timer); };
  }, [job?.id, active, yaml, section]);

  function generate() {
    if (fresh || active || !yaml.trim()) return;
    run(async () => {
      const current = await checkActive();
      if (current) return setJob(current);
      let next;
      try {
        next = await api("jobs/", {yaml, background: true});
      } catch (error) {
        if (error.item) return setJob(error.item);
        throw error;
      }
      if (next.generated) return show(next);
      submitted.current = yaml;
      setOffline(false);
      setJob(next);
    });
  }
  function cancel() {
    run(async () => setJob(await api(progressPath(job.id), {cancel: true})));
  }
  const percent = job?.total ? Math.min(job.generated ? 100 : 99, Math.floor(100 * job.done / job.total)) : 0;
  const status = offline && active ? (ru ? "Восстанавливаем связь…" : "Reconnecting…")
    : active && job.available === false ? (ru ? "Обработчик остановлен" : "Worker stopped")
    : job?.state === "queued" ? (ru ? "В очереди · впереди заданий: " : "Queued · earlier waiting jobs: ") + job.ahead
    : job?.state === "cancelled" ? (ru ? "Отменено" : "Cancelled")
    : job?.state === "failed" ? job.error
    : job?.generated ? (ru ? "Готово" : "Complete")
    : job?.done === job?.total ? (ru ? "Завершение обработки" : "Finishing")
    : (ru ? "В работе" : "Running");
  function toggle(item, key) {
    run(async () => {
      await api("jobs/" + item.id + "/", {[key]: !item[key]}, "PATCH");
      setItems((await api("jobs/?section=" + section)).items);
    });
  }
  function exportRows(format) {
    if (fresh) window.location.assign("/api/jobs/" + record.id + "/export/?format=" + format);
  }
  return (
    <main className="results-screen">
      <button
        className="back-home-button"
        type="button"
        aria-label={t.backHome}
        title={t.backHome}
        disabled={busy} onClick={onBackHome}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7"></path>
        </svg>
      </button>
      <HeaderBrand language={language} onLanguageChange={onLanguageChange} t={t} />
      <section className="results-stage" aria-label={t.resultsTitle}>
        <article className="yaml-panel">
          <div className="yaml-panel-header">
            <h1>{t.yamlTitle}</h1>
            <button type="button" className="save-schema-button" disabled={busy || !yaml.trim()} onClick={saveSchema}>
              {saveStatus === "saved" ? t.savedButton : t.saveSchema}
            </button>
            <span className="save-status" role="status">
              {saveStatus === "saved" ? t.saved : saveStatus === "saveError" ? t.saveError : ""}
            </span>
          </div>
          <div className="editor-actions">
            <button type="button" disabled={busy} onClick={() => setImporting(true)}>{t.importTitle}</button>
            <button type="button" disabled={busy} onClick={() => fileRef.current.click()}>+ YAML</button>
            <input hidden ref={fileRef} type="file" accept=".yaml,.yml"
              onChange={e => { loadFile(e.target.files[0]); e.target.value = ""; }} />
            <select aria-label={t.history} disabled={busy} value={section || ""}
              onChange={e => browse(e.target.value)}>
              <option value="">{t.overview}</option>
              {["history", "bookmarks", "archive"].map(key => <option key={key} value={key}>{t[key]}</option>)}
            </select>
          </div>
          {importing && <SchemaImportModal t={t} onClose={() => setImporting(false)}
            onAnalyze={next => { show(next); setImporting(false); }} />}
          <textarea
            onDragOver={e => e.preventDefault()}
            onDrop={e => { if (e.dataTransfer.files.length) { e.preventDefault(); loadFile(e.dataTransfer.files[0]); } }}
            className="yaml-editor"
            aria-label={t.yamlLabel}
            value={yaml}
            readOnly={busy}
            onChange={(event) => { setYaml(event.target.value); setSaveStatus(""); setSection(null); }}
          />
        </article>

        <article className="data-panel">
          <div className="data-panel-header" role="tablist" aria-label={t.resultsTabs}>
            <button
              type="button"
              role="tab"
              aria-selected={true}
              className="result-tab is-active"
              onClick={generate} disabled={!!queueError || active || busy || !!section || fresh || !yaml.trim()}
            >
              {busy ? (ru ? "Обработка…" : "Working…") : active && !section ? (ru ? "Выполняется задание" : "Job in progress") : section ? t[section] : fresh ? t.generatedTab : (ru ? "Сгенерировать набор" : "Generate dataset")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={false}
              className="result-tab"
              disabled
            >
              {t.validationTab}
            </button>
          </div>
          <div className="data-panel-content">
            {queueError && !active && <div className="job-progress" role="alert">{queueError}</div>}
            {job && <div className="job-progress">
              <strong className="job-title">{job.title}</strong>
              <div role="status">{status} · {job.done} / {job.total} {ru ? "строк" : "rows"} · {percent}%</div>
              {active ? <button disabled={busy} onClick={cancel}>{ru ? "Отменить" : "Cancel"}</button>
                : <button aria-label={t.close} onClick={() => setJob(null)}>×</button>}
              {active && <div className="job-info">
                {ru ? "Прошло " : "Elapsed "}{Math.floor(job.elapsed / 60)}:{String(job.elapsed % 60).padStart(2, "0")}
                {job.phase && " · " + job.phase + (ru ? " · ждём ответ модели" : " · waiting for model")}
                {job.state === "queued" && (ru ? " · ожидаем запуска" : " · waiting for worker")}
              </div>}
              <progress max="100" value={percent} aria-label={status} />
              {active && (section || submitted.current !== yaml) &&
                <button disabled={busy} onClick={() => run(async () => show(await api("jobs/" + job.id + "/")))}>
                  {ru ? "Вернуться к заданию" : "Resume job"}
                </button>}
              {job.generated && (!fresh || record.id !== job.id) &&
                <button onClick={() => run(async () => show(await api("jobs/" + job.id + "/")))}>
                  {ru ? "Открыть результат" : "Open result"}
                </button>}
            </div>}
            <ResultTable record={fresh ? record : null} t={t} section={section} items={items.map(item => item.id === job?.id ? {...item, state: job.state, done: job.done, total: job.total} : item)}
                         language={language} onToggle={toggle}
                         onSelect={item => run(async () => show(await api("jobs/" + item.id + "/")))} />
            <div className="download-bar">
              <span>{t.download}</span>
              {["csv", "json", "sql"].map((format) => (
                <button
                  type="button"
                  className="export-button"
                  key={format}
                  disabled={!fresh || busy} onClick={() => exportRows(format)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 2.5v7"></path>
                    <path d="m5.5 7 2.5 2.5L10.5 7"></path>
                    <path d="M3 10.5v3h10v-3"></path>
                  </svg>
                  .{format}
                </button>
              ))}
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}

function VisualYamlEditorModal({ text, language, onCancel, onSave }) {
  const ru = language === "ru";
  const [document, setDocument] = useState(null);
  const [error, setError] = useState("");
  const [selectedTable, setSelectedTable] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    try {
      const parsed = text.trim() ? yaml.load(text) : {};
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(ru ? "YAML должен описывать объект схемы." : "YAML must describe a schema object.");
      if (parsed.tables && (typeof parsed.tables !== "object" || Array.isArray(parsed.tables))) throw new Error(ru ? "Параметр tables должен быть объектом." : "The tables parameter must be an object.");
      const next = parsed.tables ? parsed : {...parsed, tables: {}};
      setDocument(next);
      setError("");
      setSelectedTable(Object.keys(next.tables || {})[0] || "");
      setDirty(false);
    } catch (parseError) {
      setDocument(null);
      setError(parseError?.message || (ru ? "Не удалось разобрать YAML." : "Could not parse YAML."));
    }
  }, [text, ru]);

  if (!document) {
    return (
      <div className="visual-editor-backdrop" role="presentation">
        <section className="visual-editor-modal" role="dialog" aria-modal="true" aria-labelledby="visual-editor-title">
          <header className="visual-editor-header">
            <h2 id="visual-editor-title">{ru ? "Визуальный редактор YAML" : "Visual YAML editor"}</h2>
            <button type="button" onClick={onCancel}>×</button>
          </header>
          <div className="visual-editor-error" role="alert">{error}</div>
          <footer className="visual-editor-footer"><button type="button" onClick={onCancel}>{ru ? "Вернуться к YAML" : "Back to YAML"}</button></footer>
        </section>
      </div>
    );
  }

  const tables = document.tables || {};
  const tableNames = Object.keys(tables);
  const table = tables[selectedTable];
  const columns = table && table.columns && typeof table.columns === "object" && !Array.isArray(table.columns) ? table.columns : {};

  function updateDocument(updater) {
    setDocument(current => {
      const next = structuredClone(current);
      updater(next);
      return next;
    });
    setDirty(true);
  }

  function cancel() {
    if (dirty && !window.confirm(ru ? "Несохранённые изменения будут потеряны. Закрыть редактор?" : "Unsaved changes will be lost. Close the editor?")) return;
    onCancel();
  }

  function renameTable(oldName, name) {
    const nextName = name.trim();
    if (!nextName || nextName === oldName || Object.prototype.hasOwnProperty.call(tables, nextName)) return;
    updateDocument(next => {
      const entries = Object.entries(next.tables);
      next.tables = Object.fromEntries(entries.map(([key, value]) => [key === oldName ? nextName : key, value]));
    });
    setSelectedTable(nextName);
  }

  function deleteTable(name) {
    if (!window.confirm(ru ? `Удалить таблицу ${name}?` : `Delete table ${name}?`)) return;
    updateDocument(next => { delete next.tables[name]; });
    setSelectedTable(Object.keys(tables).find(key => key !== name) || "");
  }

  function renameColumn(oldName, name) {
    const nextName = name.trim();
    if (!nextName || nextName === oldName || Object.prototype.hasOwnProperty.call(columns, nextName)) return;
    updateDocument(next => {
      const entries = Object.entries(next.tables[selectedTable].columns || {});
      next.tables[selectedTable].columns = Object.fromEntries(entries.map(([key, value]) => [key === oldName ? nextName : key, value]));
    });
  }

  function updateColumn(name, updater) {
    updateDocument(next => {
      const columnsData = next.tables[selectedTable].columns;
      const column = columnsData?.[name];
      if (!column || typeof column !== "object" || Array.isArray(column)) {
        columnsData[name] = {type: String(column || "string")};
      }
      updater(columnsData[name]);
    });
  }

  function addTable() {
    let name = ru ? "новая_таблица" : "new_table";
    let suffix = 2;
    while (Object.prototype.hasOwnProperty.call(tables, name)) name = `${ru ? "новая_таблица" : "new_table"}_${suffix++}`;
    updateDocument(next => { next.tables[name] = {columns: {id: {type: "integer", primary_key: true}}}; });
    setSelectedTable(name);
  }

  function addColumn() {
    let name = "new_column";
    let suffix = 2;
    while (Object.prototype.hasOwnProperty.call(columns, name)) name = `new_column_${suffix++}`;
    updateDocument(next => {
      const tableData = next.tables[selectedTable];
      tableData.columns = tableData.columns && typeof tableData.columns === "object" ? tableData.columns : {};
      tableData.columns[name] = {type: "string"};
    });
  }

  function deleteColumn(name) {
    if (!window.confirm(ru ? `Удалить поле ${name}?` : `Delete field ${name}?`)) return;
    updateDocument(next => { delete next.tables[selectedTable].columns[name]; });
  }

  function save() {
    try {
      onSave(yaml.dump(document, {lineWidth: -1, noRefs: true}));
      setDirty(false);
    } catch (saveError) {
      setError(saveError?.message || (ru ? "Не удалось сохранить YAML." : "Could not save YAML."));
    }
  }

  return (
    <div className="visual-editor-backdrop" role="presentation">
      <section className="visual-editor-modal" role="dialog" aria-modal="true" aria-labelledby="visual-editor-title">
        <header className="visual-editor-header">
          <h2 id="visual-editor-title">{ru ? "Визуальный редактор YAML" : "Visual YAML editor"}</h2>
          <button type="button" onClick={cancel} aria-label={ru ? "Закрыть" : "Close"}>×</button>
        </header>
        {error && <div className="visual-editor-error" role="alert">{error}</div>}
        <div className="visual-editor-layout">
          <aside className="visual-editor-tables">
            <div className="visual-editor-aside-title">{ru ? "Таблицы" : "Tables"}</div>
            {tableNames.map(name => (
              <button type="button" key={name} className={selectedTable === name ? "active" : ""} onClick={() => setSelectedTable(name)}>▤ {name}</button>
            ))}
            <button type="button" className="visual-editor-add" onClick={addTable}>＋ {ru ? "Новая таблица" : "New table"}</button>
          </aside>
          <div className="visual-editor-fields">
            {!selectedTable ? (
              <div className="visual-editor-empty">{ru ? "Выберите или добавьте таблицу." : "Select or add a table."}</div>
            ) : (
              <>
                <div className="visual-editor-table-name">
                  <label>{ru ? "Название таблицы" : "Table name"}
                    <input key={selectedTable} defaultValue={selectedTable} onBlur={event => renameTable(selectedTable, event.target.value)} />
                  </label>
                  <button type="button" className="danger-button" onClick={() => deleteTable(selectedTable)}>{ru ? "Удалить таблицу" : "Delete table"}</button>
                </div>
                <label className="visual-editor-table-description">{ru ? "Описание таблицы" : "Table description"}
                  <input value={table.description || ""} onChange={event => updateDocument(next => { next.tables[selectedTable].description = event.target.value; })} />
                </label>
                <div className="visual-editor-field-list">
                  {Object.entries(columns).map(([name, column]) => {
                    const config = column && typeof column === "object" && !Array.isArray(column) ? column : {type: String(column || "string")};
                    return (
                      <article className="visual-editor-field" key={name}>
                        <div className="visual-editor-field-grid">
                          <label>{ru ? "Поле" : "Field"}<input key={`${selectedTable}-${name}`} defaultValue={name} onBlur={event => renameColumn(name, event.target.value)} /></label>
                          <label>{ru ? "Тип" : "Type"}
                            <select value={config.type || "string"} onChange={event => updateColumn(name, columnConfig => { columnConfig.type = event.target.value; })}>
                              {Array.from(new Set(["string", "integer", "number", "boolean", "date", "datetime", "text", "uuid", "email", ...(config.type ? [config.type] : [])])).map(type => <option value={type} key={type}>{type}</option>)}
                            </select>
                          </label>
                          <label className="visual-editor-check"><input type="checkbox" checked={!!config.primary_key} onChange={event => updateColumn(name, columnConfig => { columnConfig.primary_key = event.target.checked; })} /> {ru ? "Первичный ключ" : "Primary key"}</label>
                        </div>
                        <label>{ru ? "Описание" : "Description"}<input value={config.description || ""} onChange={event => updateColumn(name, columnConfig => { columnConfig.description = event.target.value; })} /></label>
                        <button type="button" className="danger-button" onClick={() => deleteColumn(name)}>{ru ? "Удалить поле" : "Delete field"}</button>
                      </article>
                    );
                  })}
                  <button type="button" className="visual-editor-add-field" onClick={addColumn}>＋ {ru ? "Добавить поле" : "Add field"}</button>
                </div>
              </>
            )}
          </div>
        </div>
        <footer className="visual-editor-footer">
          <button type="button" onClick={cancel}>{ru ? "Отмена" : "Cancel"}</button>
          <button type="button" className="primary" onClick={save}>{ru ? "Сохранить изменения" : "Save changes"}</button>
        </footer>
      </section>
    </div>
  );
}

function App() {
  const promptRef = useRef(null);
  const [language, setLanguage] = useState("ru");
  const [result, setResult] = useState(null);
  const [last, setLast] = useState(null);
  const [showPostgresModal, setShowPostgresModal] = useState(false);
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [workspaceYaml, setWorkspaceYaml] = useState("");
  const [showVisualEditor, setShowVisualEditor] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showYamlHelp, setShowYamlHelp] = useState(false);
  const [generationRules, setGenerationRules] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("datafabric-generation-rules") || "{}");
    } catch {
      return {};
    }
  });
  const [workspaceYamlStatus, setWorkspaceYamlStatus] = useState("");
  const [sidebarPage, setSidebarPage] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dataGridTab, setDataGridTab] = useState("generated");
  const [treeTab, setTreeTab] = useState("Items");
  const [selectedTable, setSelectedTable] = useState("employees");
  const [tablePanel, setTablePanel] = useState("columns");
  const [constructorTable, setConstructorTable] = useState("employees");
  const [constructorSearch, setConstructorSearch] = useState("");
  const [constructorSchemas, setConstructorSchemas] = useState({
    employees: [
      ["employees", "emp_no", "emp_no", "int", "", "employee identifier"],
      ["", "", "first_name", "varchar(14)", "", "first name"],
      ["", "", "last_name", "varchar(16)", "", "last name"],
      ["", "", "gender", "enum", "", "gender"],
    ],
    departments: [
      ["departments", "department_id", "department_id", "int", "", "department identifier"],
      ["", "", "name", "varchar(80)", "", "department name"],
    ],
    customers: [
      ["customers", "customer_id", "customer_id", "int", "", "customer identifier"],
      ["", "", "email", "varchar(255)", "", "customer email"],
      ["", "", "name", "varchar(120)", "", "customer name"],
    ],
  });
  const t = translations[language];
  const activeConstructorRows = constructorSchemas[constructorTable];

  function constructorSchemasToYaml(schemas) {
    const current = workspaceYaml.trim() ? yaml.load(workspaceYaml) : {};
    const document = current && typeof current === "object" && !Array.isArray(current) ? structuredClone(current) : {};
    document.tables = Object.fromEntries(Object.entries(schemas).map(([tableName, rows]) => {
      const existingTable = document.tables?.[tableName] || {};
      const columns = {};
      rows.forEach(row => {
        const name = row[2] || row[1];
        if (!name) return;
        const config = {type: row[3] || "string"};
        if (row[1] && row[1] === name) config.primary_key = true;
        if (row[5]) config.description = row[5];
        columns[name] = config;
      });
      return [tableName, {...existingTable, columns}];
    }));
    return yaml.dump(document, {lineWidth: -1, noRefs: true});
  }

  function syncConstructorSchemas(nextSchemas) {
    setConstructorSchemas(nextSchemas);
    try {
      const nextYaml = constructorSchemasToYaml(nextSchemas);
      setWorkspaceYaml(nextYaml);
      if (promptRef.current) promptRef.current.innerText = nextYaml;
    } catch (error) {
      window.alert(error.message);
    }
  }

  useEffect(() => {
    if (!workspaceYaml.trim()) return;
    try {
      const parsed = yaml.load(workspaceYaml);
      if (!parsed?.tables || typeof parsed.tables !== "object" || Array.isArray(parsed.tables)) return;
      const nextSchemas = Object.fromEntries(Object.entries(parsed.tables).map(([tableName, table]) => {
        if (!table?.columns || typeof table.columns !== "object" || Array.isArray(table.columns)) return [tableName, [[tableName, "", "id", "integer", "", ""]]];
        return [tableName, Object.entries(table.columns).map(([columnName, column], index) => {
          const config = column && typeof column === "object" && !Array.isArray(column) ? column : {type: String(column || "string")};
          return [index === 0 ? tableName : "", config.primary_key ? columnName : "", columnName, config.type || "string", "", config.description || ""];
        })];
      }));
      setConstructorSchemas(nextSchemas);
      if (!Object.prototype.hasOwnProperty.call(nextSchemas, constructorTable)) setConstructorTable(Object.keys(nextSchemas)[0] || "");
    } catch {}
  }, [workspaceYaml]);

  function updateConstructorCell(rowIndex, cellIndex, value) {
    syncConstructorSchemas({
      ...constructorSchemas,
      [constructorTable]: constructorSchemas[constructorTable].map((row, index) =>
        index === rowIndex ? row.map((cell, columnIndex) => columnIndex === cellIndex ? value : cell) : row
      ),
    });
  }

  function addConstructorColumn() {
    syncConstructorSchemas({
      ...constructorSchemas,
      [constructorTable]: [...constructorSchemas[constructorTable], ["", "", "new_column", "string", "", ""]],
    });
  }

  function addConstructorTable() {
    const baseName = "table_" + (Object.keys(constructorSchemas).length + 1);
    syncConstructorSchemas({
      ...constructorSchemas,
      [baseName]: [[baseName, "id", "id", "integer", "", ""]],
    });
    setConstructorTable(baseName);
  }

  function renameConstructorTable() {
    const name = window.prompt(language === "ru" ? "Новое имя таблицы" : "New table name", constructorTable);
    const nextName = name?.trim();
    if (!nextName || nextName === constructorTable || Object.prototype.hasOwnProperty.call(constructorSchemas, nextName)) return;
    syncConstructorSchemas(Object.fromEntries(Object.entries(constructorSchemas).map(([key, rows]) => [
      key === constructorTable ? nextName : key,
      rows.map((row, index) => index === 0 ? [nextName, ...row.slice(1)] : row),
    ])));
    setConstructorTable(nextName);
  }

  function deleteConstructorTable() {
    if (!window.confirm(language === "ru" ? `Удалить таблицу ${constructorTable}?` : `Delete table ${constructorTable}?`)) return;
    const nextSchemas = Object.fromEntries(Object.entries(constructorSchemas).filter(([name]) => name !== constructorTable));
    syncConstructorSchemas(nextSchemas);
    setConstructorTable(Object.keys(nextSchemas)[0] || "");
  }

  function deleteConstructorColumn(rowIndex) {
    syncConstructorSchemas({
      ...constructorSchemas,
      [constructorTable]: constructorSchemas[constructorTable].filter((_, index) => index !== rowIndex),
    });
  }

  function downloadDataset(format) {
    const contents = format === "csv"
      ? "name,master_template,type,industry\nAnalysis Name,Founder Break-Even Calculator,Comparable,Bank\n"
      : format === "json"
        ? JSON.stringify([{name:"Analysis Name", masterTemplate:"Founder Break-Even Calculator", type:"Comparable", industry:"Bank"}], null, 2)
        : "CREATE TABLE employees (emp_no INTEGER PRIMARY KEY);\n";
    const blob = new Blob([contents], {type: "text/plain;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dataset." + format;
    link.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem("datafabric-generation-rules", JSON.stringify(generationRules));
    } catch {}
  }, [generationRules]);

  useEffect(() => {
    if (!showWorkspace) return;
    try {
      if (!localStorage.getItem("datafabric-onboarding-seen")) setShowOnboarding(true);
    } catch {}
  }, [showWorkspace]);

  // The landing page uses auto height. The existing workspace panels need a definite parent height.
  useEffect(() => {
    document.getElementById("root").style.height = showWorkspace ? "100vh" : "";
  }, [showWorkspace]);

  function leave() {
    setUser(null);
    setResult(null);
    setLast(null);
    setSidebarPage(null);
    setShowWorkspace(false);
    setShowPostgresModal(false);
    setBusy(false);
  }
  useEffect(() => {
    let active = true;
    initialSession ??= api("auth/me/");
    initialSession.then(data => { if (active) setUser(data.user); }).catch(() => { initialSession = null; });
    const expired = () => { leave(); setAuthMode("signIn"); };
    window.addEventListener("session-expired", expired);
    return () => { active = false; window.removeEventListener("session-expired", expired); };
  }, []);

  async function work(fn) {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (error) { window.alert(error.message); }
    finally { setBusy(false); }
  }
  function open(record) {
    setShowPostgresModal(false);
    setResult(record);
    if (!record.section) setLast(record);
  }
  function navigate(section) {
    setResult(null);
    setShowWorkspace(false);
    setSidebarPage(section);
  }
  function attach(file) {
    if (!file) return;
    work(async () => {
      if (file.size > 262144) throw new Error("YAML ≤ 256 KB");
      const yaml = await file.text();
      open({yaml});
    });
  }
  function selectFile() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".yaml,.yml";
    input.onchange = () => attach(input.files[0]);
    input.click();
  }
  function send() {
    const text = (workspaceYaml || promptRef.current?.innerText || "").trim();
    if (!text) { promptRef.current.focus(); return; }
    work(async () => {
      const yamlInput = /^(?:version|tables)\s*:/m.test(text) || text.startsWith("{");
      if (yamlInput) open(await api("jobs/", {yaml: text}));
      else open(await api("schemas/from-text/", {text}));
    });
  }

  function updateWorkspaceText(text) {
    setWorkspaceYaml(text);
    const looksLikeYaml = /^(?:version|tables)\s*:/m.test(text) || text.trimStart().startsWith("{");
    if (!looksLikeYaml) {
      setWorkspaceYamlStatus("");
      return;
    }
    try {
      const parsed = yaml.load(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(language === "ru" ? "YAML должен описывать объект схемы." : "YAML must describe a schema object.");
      setWorkspaceYamlStatus(language === "ru" ? "YAML корректен" : "YAML is valid");
    } catch (error) {
      setWorkspaceYamlStatus(language === "ru" ? "Ошибка YAML: " : "YAML error: " + (error?.reason || error?.message || ""));
    }
  }

  if (result || (showWorkspace && !CHAT_ENABLED)) {
    return (
      <ResultsScreen
        initial={result || {}} onRecord={setLast}
        language={language}
        onLanguageChange={setLanguage}
        onBackHome={() => { setResult(null); if (!CHAT_ENABLED) setShowWorkspace(false); }}
      />
    );
  }

  if (sidebarPage) {
    return (
      <div className="app">
        <Sidebar t={t} navigate={navigate} language={language} active={sidebarPage} />
        <SidebarPage
          section={sidebarPage}
          language={language}
          onOpenWorkspace={() => { setSidebarPage(null); setShowWorkspace(true); }}
          onOpenRecord={item => work(async () => {
            setSidebarPage(null);
            setResult(await api("jobs/" + item.id + "/"));
          })}
        />
      </div>
    );
  }

  if (!showWorkspace) {
    return (
      <>
        <LandingPage
          language={language}
          onLanguageChange={setLanguage}
          onOpenAuth={setAuthMode}
          user={user}
          onExit={() => work(async () => { await api("auth/logout/", {}); leave(); })}
          onOpenGenerator={() => setShowWorkspace(true)}
          t={t}
        />
        {authMode && (
          <RegistrationDialog
            initialMode={authMode}
            onSuccess={account => { setUser(account); setAuthMode(null); setShowWorkspace(true); }}
            onClose={() => setAuthMode(null)}
            t={t}
          />
        )}
      </>
    );
  }

  return (
    <div className="app">
      <Sidebar t={t} navigate={navigate} language={language} active="archive" />
      <main className="main">
        <button className="workspace-home-link" type="button" disabled={busy} onClick={() => setShowWorkspace(false)}>
          ← {t.home}
        </button>
        <HeaderBrand language={language} onLanguageChange={setLanguage} t={t} />
        <section className="workspace generator-workspace" aria-labelledby="workspace-title">
          <h1 id="workspace-title" className="sr-only">{t.headline}</h1>
          <div className="workspace-utility-actions">
            <button type="button" onClick={() => setShowOnboarding(true)}>{language === "ru" ? "Быстрый старт" : "Quick start"}</button>
            <button type="button" onClick={() => setShowYamlHelp(true)}>{language === "ru" ? "Справка YAML" : "YAML help"}</button>
          </div>
          <div className="reference-generator">
            <section className="reference-top">
              <div className="reference-editor">
                <div className="reference-section-title">
                  <h2>{language === "ru" ? "YAML-редактор" : "YAML editor"}</h2>
                  <button type="button">↓ {language === "ru" ? "Экспорт схемы" : "Export schema"}</button>
                </div>
                <div
                  ref={promptRef}
                  className="reference-editor-input"
                  contentEditable={busy ? false : "plaintext-only"}
                  suppressContentEditableWarning
                  role="textbox"
                  aria-label={t.promptLabel}
                  data-placeholder={language === "ru" ? "Опишите схему или вставьте YAML" : "Describe a schema or paste YAML"}
                />
                <div className="reference-editor-actions">
                  <label><input type="checkbox" /> {language === "ru" ? "Сгенерировать с ошибками" : "Generate with errors"}</label>
                  <button type="button" onClick={selectFile}>⌁ {language === "ru" ? "Прикрепить файл" : "Attach file"}</button>
                  <button type="button" className="reference-submit" onClick={send}>{language === "ru" ? "Отправить" : "Submit"}</button>
                </div>
              </div>
              <aside className="reference-download">
                <h2>{language === "ru" ? "Скачать набор данных" : "Download dataset"}</h2>
                <div><button type="button">↓ .csv</button><button type="button">↓ .sql</button><button type="button">↓ .json</button></div>
              </aside>
            </section>

            <section className="reference-data-grid">
              <div className="reference-data-grid-tabs">
                <button type="button" className={dataGridTab === "generated" ? "active" : ""} onClick={() => setDataGridTab("generated")}>{language === "ru" ? "Сгенерированный набор" : "Generated set"}</button>
                <button type="button" className={dataGridTab === "validation" ? "active" : ""} onClick={() => setDataGridTab("validation")}>{language === "ru" ? "Валидация" : "Validation"}</button>
              </div>
              {dataGridTab === "validation" ? (
                <div className="reference-validation">{language === "ru" ? "Ошибок валидации не обнаружено." : "No validation errors found."}</div>
              ) : <div className="reference-data-grid-table">
                <div className="reference-data-grid-head">
                  <span>Name</span><span>Master Template</span><span>Type</span><span>Industry</span>
                </div>
                {[
                  ["Analysis Name", "Founder Break-Even Calculator", "Comparable", "Bank"],
                  ["Startup liquidity calculator", "Founder Break-Even Calculator", "Merger", "Bank"],
                  ["Asset Allocation", "Founder Break-Even Calculator", "Comparable", "Internet Services"],
                  ["Analysis Name", "Founder Break-Even Calculator", "Comparable", "Bank"],
                ].map((row, index) => (
                  <button type="button" className="reference-data-grid-row" key={index} onClick={() => setSelectedTable(row[0] === "Asset Allocation" ? "departments" : "employees")}>
                    {row.map((cell, cellIndex) => <span key={cellIndex}>{cell}</span>)}
                  </button>
                ))}
              </div>}
              <div className="reference-download-bar">
                <strong>{language === "ru" ? "Скачать:" : "Download:"}</strong>
                <button type="button" onClick={() => downloadDataset("csv")}>↓ .csv</button>
                <button type="button" onClick={() => downloadDataset("json")}>↓ .json</button>
                <button type="button" onClick={() => downloadDataset("sql")}>↓ .sql</button>
              </div>
            </section>

            <section className="reference-constructor">
              <h2>{language === "ru" ? "YAML-конструктор" : "YAML constructor"}</h2>
              <div className="reference-constructor-layout">
                <aside className="reference-tree">
                  <div className="reference-tree-tools">
                    <button type="button" title="Items">⊙</button>
                    <button type="button" title="History">↶</button>
                    <button type="button" title="Layout">▦</button>
                  </div>
                  <input aria-label="Search" placeholder={language === "ru" ? "Поиск объектов…" : "Search objects…"} />
                  <div className="reference-tree-tabs">
                    {["Items", "Favorites", "History"].map(tab => (
                      <button type="button" className={treeTab === tab ? "active" : ""} onClick={() => setTreeTab(tab)} key={tab}>{tab}</button>
                    ))}
                  </div>
                  <strong>Functions</strong>
                  <strong>Tables</strong>
                  {["3_departments", "actor", "b_table", "btable", "company", "customers", "departments", "employees", "events"].map((table, index) => (
                    <button type="button" className={selectedTable === table ? "active" : ""} onClick={() => setSelectedTable(table)} key={table}>▤ {table}</button>
                  ))}
                </aside>
                <div className="reference-table">
                  <div className="reference-table-title">
                    <strong>Name</strong><button type="button" className={tablePanel === "columns" ? "active" : ""} onClick={() => setTablePanel("columns")}>{selectedTable}</button><strong>Primary</strong><span>{selectedTable === "employees" ? "emp_no" : "id"}</span>
                    <button type="button" className={tablePanel === "triggers" ? "active" : ""} onClick={() => setTablePanel("triggers")}>Triggers</button>
                    <button type="button" className={tablePanel === "definition" ? "active" : ""} onClick={() => setTablePanel("definition")}>Definition</button>
                  </div>
                  {tablePanel !== "columns" && (
                    <div className="reference-table-panel">
                      {tablePanel === "triggers" ? "No triggers configured." : "Table definition: " + selectedTable}
                    </div>
                  )}
                  <div className="reference-table-grid reference-table-head">
                    <span>#</span><span>column_name</span><span>data_type</span><span>character_set</span><span>collation</span><span>is_nullable</span><span>column_default</span><span>extra</span>
                  </div>
                  {[
                    ["1", "emp_no", "int(11)", "NULL", "NULL", "NO", "NULL", "EMPTY"],
                    ["2", "birth_date", "date", "NULL", "NULL", "NO", "NULL", "EMPTY"],
                    ["3", "first_name", "varchar(14)", "utf8mb4", "utf8mb4_0900_ai_ci", "NO", "EMPTY", "EMPTY"],
                    ["4", "last_name", "varchar(16)", "utf8mb4", "utf8mb4_0900_ai_ci", "NO", "EMPTY", "EMPTY"],
                    ["5", "gender", "enum('M','F')", "utf8mb4", "utf8mb4_0900_ai_ci", "NO", "NULL", "EMPTY"],
                    ["6", "hire_date", "date", "NULL", "NULL", "NO", "NULL", "EMPTY"],
                    ["7", "email", "text", "utf8mb4", "utf8mb4_0900_ai_ci", "YES", "NULL", "EMPTY"],
                  ].map((row, index) => (
                    <div className="reference-table-grid" key={index}>{row.map((cell, cellIndex) => <span key={cellIndex}>{cell}</span>)}</div>
                  ))}
                  <div className="reference-index-title">index_name&nbsp;&nbsp; index_algorithm&nbsp;&nbsp; is_unique&nbsp;&nbsp; column_name</div>
                  <div className="reference-index-grid">
                    <span>PRIMARY</span><span>BTREE</span><span>TRUE</span><span>emp_no</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
          {true && (
          <div className="legacy-generator">
          <div className="generator-banner">
            <div className="generator-banner-question">?</div>
            <div className="generator-banner-text">
              {language === "ru" ? "С нами ты сможешь:" : "With us you can:"}
              <span>{language === "ru" ? "Возможность 1" : "Capability 1"}</span>
              <span>{language === "ru" ? "Возможность 2" : "Capability 2"}</span>
              <span>{language === "ru" ? "Возможность 3" : "Capability 3"}</span>
            </div>
          </div>
          <h2 className="generator-work-title">
            {language === "ru" ? "Выполняй работу с нами - быстро и надежно!" : "Do the work with us - fast and reliably!"}
          </h2>
          <div className="generator-task-card">
            <div>{language === "ru" ? "Опишите схему, перетащите YAML или импортируйте из PostgreSQL" : "Describe a schema, drop YAML or import from PostgreSQL"}</div>
            <div className="generator-task-actions">
              <label><input type="checkbox" /> {language === "ru" ? "Сгенерировать с ошибками" : "Generate with errors"}</label>
              <button type="button" onClick={selectFile}>⌁ {language === "ru" ? "Прикрепить файл" : "Attach file"}</button>
              <button type="button" className="generator-submit" onClick={() => setShowPostgresModal(true)}>
                {language === "ru" ? "Отправить" : "Submit"}
              </button>
            </div>
          </div>
          <div className="postgres-dashed-panel">
            <h3>{language === "ru" ? "Импорт схемы из PostgreSQL" : "Import schema from PostgreSQL"}</h3>
            <p>{language === "ru" ? "Выполните этот скрипт в вашей локальной СУБД и вставьте результат ниже" : "Run this script in your local DB and paste the result below"}</p>
            <button type="button" onClick={() => setShowPostgresModal(true)}>
              {language === "ru" ? "Открыть импорт схемы" : "Open schema import"}
            </button>
          </div>
          <div className="templates-card">
            <div className="templates-grid templates-head">
              <span>Name</span><span>Master Template</span><span>Type</span><span>Industry</span><span>Author</span><span>Created</span><span>Edited</span>
            </div>
            {[
              ["Analysis Name", "Founder Break-Even Calculator", "Comparable", "Bank", "John Smith", "21.03.2021", "14.07.2021"],
              ["Startup liquidity calculator", "Founder Break-Even Calculator", "Merger", "Bank", "John Smith", "21.03.2021", "14.07.2021"],
              ["Asset Allocation", "Founder Break-Even Calculator", "Comparable", "Internet Services", "John Smith", "21.03.2021", "14.07.2021"],
              ["Analysis Name", "Founder Break-Even Calculator", "Comparable", "Bank", "John Smith", "21.03.2021", "14.07.2021"],
            ].map((row, index) => (
              <div className="templates-grid templates-row" key={index}>{row.map((cell, cellIndex) => <span key={cellIndex}>{cell}</span>)}</div>
            ))}
          </div>

          <div className="generator-editors">
            <div className="yaml-editor-card">
              <div className="generator-section-title">
                <h2>{language === "ru" ? "YAML-редактор" : "YAML editor"}</h2>
                <button type="button" className="export-button">↓ {language === "ru" ? "Экспорт схемы" : "Export schema"}</button>
              </div>
              <div
                ref={promptRef}
                className="prompt-input yaml-input"
                contentEditable={busy ? false : "plaintext-only"}
                onInput={event => updateWorkspaceText(event.currentTarget.innerText)}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); attach(e.dataTransfer.files[0]); }}
                suppressContentEditableWarning
                role="textbox"
                aria-label={t.promptLabel}
                data-placeholder={language === "ru" ? "Текст и YAML-редактор, SQL" : "Text and YAML editor, SQL"}
              />
              {workspaceYamlStatus && <div className={`workspace-yaml-status ${/ошибка|error/i.test(workspaceYamlStatus) ? "is-error" : "is-valid"}`} role="status">{workspaceYamlStatus}</div>}
              <div className="yaml-editor-footer">
                <label><input type="checkbox" /> {language === "ru" ? "Сгенерировать с ошибками" : "Generate with errors"}</label>
                <button className="send-button" type="button" disabled={busy} onClick={send}>{busy ? "…" : (language === "ru" ? "Отправить" : "Submit")}</button>
              </div>
            </div>
            <aside className="dataset-card">
              <h2>{language === "ru" ? "Скачать набор данных" : "Download dataset"}</h2>
              <div className="dataset-buttons">
                <button type="button">↓ .csv</button><button type="button">↓ .sql</button><button type="button">↓ .json</button>
              </div>
            </aside>
          </div>

          <GenerationRules
            text={workspaceYaml || promptRef.current?.innerText || ""}
            language={language}
            rules={generationRules}
            onRulesChange={setGenerationRules}
          />

          <div className="constructor-card">
            <div className="constructor-card-heading">
              <h2>{language === "ru" ? "YAML-конструктор" : "YAML constructor"}</h2>
              <button type="button" onClick={() => {
                const text = promptRef.current?.innerText || workspaceYaml;
                setWorkspaceYaml(text);
                setShowVisualEditor(true);
              }}>{language === "ru" ? "Открыть редактор" : "Open editor"}</button>
            </div>
            <div className="constructor-layout">
              <aside className="constructor-tree">
                <div className="constructor-tools">⌾ &nbsp; ▤ &nbsp; ▦</div>
                <input
                  aria-label="Search"
                  placeholder={language === "ru" ? "Поиск..." : "Search..."}
                  value={constructorSearch}
                  onChange={e => setConstructorSearch(e.target.value)}
                />
                <div className="tree-section">▾ Functions</div>
                <div className="tree-section">▾ Tables
                  {Object.keys(constructorSchemas).filter(table => table.includes(constructorSearch.toLowerCase())).map(table => (
                    <button type="button" className={constructorTable === table ? "active" : ""} onClick={() => setConstructorTable(table)} key={table}>
                      ▤ {table}
                    </button>
                  ))}
                  <button type="button" onClick={addConstructorTable}>＋ {language === "ru" ? "Новая таблица" : "New table"}</button>
                  {constructorTable && (
                    <div className="constructor-table-actions">
                      <button type="button" onClick={renameConstructorTable}>{language === "ru" ? "Переименовать" : "Rename"}</button>
                      <button type="button" className="danger" onClick={deleteConstructorTable}>{language === "ru" ? "Удалить" : "Delete"}</button>
                    </div>
                  )}
                </div>
              </aside>
              <div className="constructor-table-wrap">
                <div className="constructor-grid constructor-grid-head"><span>Name</span><span>Primary</span><span>Column name</span><span>Data type</span><span>Triggers</span><span>Definition</span><span></span></div>
                {activeConstructorRows.map((row, index) => (
                  <div className="constructor-grid constructor-grid-editable" key={index}>
                    {row.map((cell, cellIndex) => (
                      <input
                        value={cell}
                        aria-label={`Column field ${cellIndex + 1}`}
                        onChange={e => updateConstructorCell(index, cellIndex, e.target.value)}
                        key={cellIndex}
                      />
                    ))}
                    {index > 0 && <button type="button" onClick={() => deleteConstructorColumn(index)} aria-label="Delete column">×</button>}
                  </div>
                ))}
                <button type="button" className="constructor-add-column" onClick={addConstructorColumn}>＋ {language === "ru" ? "Добавить колонку" : "Add column"}</button>
              </div>
            </div>
          </div>
          </div>
          )}
        </section>
        {showPostgresModal && (
          <SchemaImportModal
            onClose={() => setShowPostgresModal(false)}
            t={t}
            onAnalyze={open}
          />
        )}
        {showVisualEditor && (
          <VisualYamlEditorModal
            text={workspaceYaml || promptRef.current?.innerText || ""}
            language={language}
            onCancel={() => setShowVisualEditor(false)}
            onSave={nextYaml => {
              setWorkspaceYaml(nextYaml);
              if (promptRef.current) promptRef.current.innerText = nextYaml;
              setShowVisualEditor(false);
            }}
          />
        )}
        {showOnboarding && (
          <OnboardingWizard
            language={language}
            onClose={() => {
              setShowOnboarding(false);
              try { localStorage.setItem("datafabric-onboarding-seen", "1"); } catch {}
            }}
            onOpenImport={() => { setShowOnboarding(false); setShowPostgresModal(true); }}
            onOpenVisualEditor={() => { setShowOnboarding(false); setShowVisualEditor(true); }}
            onOpenHelp={() => { setShowOnboarding(false); setShowYamlHelp(true); }}
          />
        )}
        {showYamlHelp && <YamlHelp language={language} onClose={() => setShowYamlHelp(false)} />}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
