import React, { useEffect, useMemo, useRef, useState } from 'react';
import { recordUuid, runQuery } from './uuidLog';

const locales = [
  { code: 'en-US', label: 'English (US)', dir: 'ltr' },
  { code: 'es-ES', label: 'Español (ES)', dir: 'ltr' },
  { code: 'fr-FR', label: 'Français (FR)', dir: 'ltr' },
  { code: 'ar-SA', label: 'العربية (SA)', dir: 'rtl' },
  { code: 'he-IL', label: 'עברית (IL)', dir: 'rtl' }
];

const translations = {
  'en-US': {
    title: 'UUID v7 Generator',
    subtitle: 'Time-ordered identifiers for modern systems.',
    generate: 'generate',
    placeholder: 'Click generate to create a UUID v7',
    languageLabel: 'Language',
    themeLabel: 'Theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    queryTitle: 'SQLite Console',
    queryLabel: 'SQL statement',
    queryPlaceholder: 'SELECT * FROM uuid_log ORDER BY id DESC LIMIT 10;',
    execute: 'Execute',
    resultsTitle: 'Results',
    emptyResults: 'No rows returned.'
  },
  'es-ES': {
    title: 'Generador de UUID v7',
    subtitle: 'Identificadores ordenados por tiempo para sistemas modernos.',
    generate: 'Generar',
    placeholder: 'Haz clic en generar para crear un UUID v7',
    languageLabel: 'Idioma',
    themeLabel: 'Tema',
    themeSystem: 'Sistema',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    queryTitle: 'Consola SQLite',
    queryLabel: 'Sentencia SQL',
    queryPlaceholder: 'SELECT * FROM uuid_log ORDER BY id DESC LIMIT 10;',
    execute: 'Ejecutar',
    resultsTitle: 'Resultados',
    emptyResults: 'No se devolvieron filas.'
  },
  'fr-FR': {
    title: 'Générateur UUID v7',
    subtitle: 'Identifiants ordonnés par le temps pour les systèmes modernes.',
    generate: 'Générer',
    placeholder: 'Cliquez sur générer pour créer un UUID v7',
    languageLabel: 'Langue',
    themeLabel: 'Thème',
    themeSystem: 'Système',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    queryTitle: 'Console SQLite',
    queryLabel: 'Instruction SQL',
    queryPlaceholder: 'SELECT * FROM uuid_log ORDER BY id DESC LIMIT 10;',
    execute: 'Exécuter',
    resultsTitle: 'Résultats',
    emptyResults: 'Aucune ligne renvoyée.'
  },
  'ar-SA': {
    title: 'مولد UUID v7',
    subtitle: 'معرفات مرتبة زمنيا للأنظمة الحديثة.',
    generate: 'إنشاء',
    placeholder: 'اضغط على إنشاء لتوليد UUID v7',
    languageLabel: 'اللغة',
    themeLabel: 'المظهر',
    themeSystem: 'النظام',
    themeLight: 'فاتح',
    themeDark: 'داكن',
    queryTitle: 'وحدة تحكم SQLite',
    queryLabel: 'عبارة SQL',
    queryPlaceholder: 'SELECT * FROM uuid_log ORDER BY id DESC LIMIT 10;',
    execute: 'تنفيذ',
    resultsTitle: 'النتائج',
    emptyResults: 'لا توجد صفوف.'
  },
  'he-IL': {
    title: 'מחולל UUID v7',
    subtitle: 'מזהים מסודרים בזמן למערכות מודרניות.',
    generate: 'צור',
    placeholder: 'לחץ על צור כדי ליצור UUID v7',
    languageLabel: 'שפה',
    themeLabel: 'ערכת נושא',
    themeSystem: 'מערכת',
    themeLight: 'בהיר',
    themeDark: 'כהה',
    queryTitle: 'מסוף SQLite',
    queryLabel: 'שאילתת SQL',
    queryPlaceholder: 'SELECT * FROM uuid_log ORDER BY id DESC LIMIT 10;',
    execute: 'הרץ',
    resultsTitle: 'תוצאות',
    emptyResults: 'לא הוחזרו שורות.'
  }
};

const themeOptions = [
  { value: 'system', labelKey: 'themeSystem' },
  { value: 'light', labelKey: 'themeLight' },
  { value: 'dark', labelKey: 'themeDark' }
];

const getInitialLocale = () => {
  const preferred = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || 'en-US'];

  for (const candidate of preferred) {
    const exact = locales.find((entry) => entry.code === candidate);
    if (exact) {
      return exact.code;
    }
    const prefix = candidate.split('-')[0];
    const fallback = locales.find((entry) => entry.code.startsWith(prefix));
    if (fallback) {
      return fallback.code;
    }
  }
  return 'en-US';
};

const bytesToUuid = (bytes) => {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join('')
  ].join('-');
};

const generateUuidV7 = () => {
  const timestamp = BigInt(Date.now());
  const bytes = new Uint8Array(16);

  bytes[0] = Number((timestamp >> 40n) & 0xffn);
  bytes[1] = Number((timestamp >> 32n) & 0xffn);
  bytes[2] = Number((timestamp >> 24n) & 0xffn);
  bytes[3] = Number((timestamp >> 16n) & 0xffn);
  bytes[4] = Number((timestamp >> 8n) & 0xffn);
  bytes[5] = Number(timestamp & 0xffn);

  const random = crypto.getRandomValues(new Uint8Array(10));
  const randA = ((random[0] << 4) | (random[1] >> 4)) & 0x0fff;

  bytes[6] = 0x70 | ((randA >> 8) & 0x0f);
  bytes[7] = randA & 0xff;

  for (let i = 0; i < 8; i += 1) {
    bytes[8 + i] = random[i + 2];
  }

  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  return bytesToUuid(bytes);
};

const App = () => {
  const [uuid, setUuid] = useState('');
  const [locale, setLocale] = useState(getInitialLocale);
  const [theme, setTheme] = useState('system');
  const [queryText, setQueryText] = useState(
    'SELECT * FROM uuid_log ORDER BY id DESC LIMIT 10;'
  );
  const [queryResult, setQueryResult] = useState({ columns: [], rows: [] });
  const [queryError, setQueryError] = useState('');
  const toastTimeoutRef = useRef(null);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const panelRef = useRef(null);
  const resizeStateRef = useRef({ dragging: false, startX: 0, startWidth: 0 });
  const panelWidthRef = useRef(360);

  const currentLocale = useMemo(
    () => locales.find((entry) => entry.code === locale) || locales[0],
    [locale]
  );
  const copy = translations[locale] || translations['en-US'];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = currentLocale.dir;
  }, [locale, currentLocale.dir]);

  useEffect(() => {
    if (theme === 'system') {
      document.documentElement.removeAttribute('data-theme');
      return;
    }
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleGenerate = () => {
    const newUuid = generateUuidV7();
    const createdAt = new Date().toISOString();
    const browserLanguage = locale;

    setUuid(newUuid);

    recordUuid({ uuid: newUuid, createdAt, browserLanguage }).catch((error) => {
      console.error('Failed to store UUID history entry.', error);
    });
  };

  const handleExecute = async () => {
    try {
      setQueryError('');
      if (!queryText.trim()) {
        throw new Error('SQL statement is empty.');
      }
      const result = await runQuery(queryText);
      setQueryResult(result);
    } catch (error) {
      setQueryResult({ columns: [], rows: [] });
      setQueryError(error?.message || 'Query failed.');
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current);
      }
      toastTimeoutRef.current = window.setTimeout(() => {
        setQueryError('');
        toastTimeoutRef.current = null;
      }, 4000);
    }
  };

  const handleResizeStart = (event) => {
    if (!panelRef.current) {
      return;
    }
    resizeStateRef.current = {
      dragging: true,
      startX: event.clientX,
      startWidth: panelRef.current.getBoundingClientRect().width
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  useEffect(() => {
    const handleResizeMove = (event) => {
      if (!resizeStateRef.current.dragging || !panelRef.current) {
        return;
      }
      const delta = resizeStateRef.current.startX - event.clientX;
      const maxWidth = Math.floor(window.innerWidth * 0.85);
      const nextWidth = Math.max(220, Math.min(maxWidth, resizeStateRef.current.startWidth + delta));
      panelRef.current.style.width = `${nextWidth}px`;
    };

    const handleResizeEnd = () => {
      if (!resizeStateRef.current.dragging) {
        return;
      }
      resizeStateRef.current.dragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', handleResizeMove);
    window.addEventListener('mouseup', handleResizeEnd);

    return () => {
      window.removeEventListener('mousemove', handleResizeMove);
      window.removeEventListener('mouseup', handleResizeEnd);
    };
  }, []);

  return (
    <main className="page">
      <div className="layout">
        <section className="app">
          <header className="app__header">
            <div>
              <p className="app__eyebrow">UUID v7</p>
              <h1 className="app__title">{copy.title}</h1>
              <p className="app__subtitle">{copy.subtitle}</p>
            </div>
            <div className="app__controls">
              <label className="field">
                <span>{copy.languageLabel}</span>
                <select
                  data-testid="lang-select"
                  value={locale}
                  onChange={(event) => setLocale(event.target.value)}
                >
                  {locales.map((entry) => (
                    <option key={entry.code} value={entry.code}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{copy.themeLabel}</span>
                <select
                  value={theme}
                  onChange={(event) => setTheme(event.target.value)}
                >
                  {themeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {copy[option.labelKey]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </header>
          <div className="app__body">
            <label className="field field--full">
              <span>{copy.title}</span>
              <input
                data-testid="uuid-output"
                readOnly
                dir="ltr"
                placeholder={copy.placeholder}
                value={uuid}
                aria-label="UUID v7"
              />
            </label>
            <button className="generate" type="button" onClick={handleGenerate}>
              {copy.generate}
            </button>
          </div>
        </section>

        <aside
          className={`panel ${isPanelCollapsed ? 'panel--collapsed' : ''}`}
          ref={panelRef}
        >
          <div
            className="panel__resize-handle"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panel"
            onMouseDown={handleResizeStart}
          />
          <button
            className="panel__toggle"
            type="button"
            onClick={() => {
              setIsPanelCollapsed((prev) => {
                const next = !prev;
                if (panelRef.current) {
                  if (next) {
                    panelWidthRef.current = panelRef.current.getBoundingClientRect().width;
                    panelRef.current.style.width = '56px';
                  } else {
                    panelRef.current.style.width = `${panelWidthRef.current}px`;
                  }
                }
                return next;
              });
            }}
            aria-label={isPanelCollapsed ? 'Expand panel' : 'Collapse panel'}
          >
            {isPanelCollapsed ? '>>' : '<<'}
          </button>
          {!isPanelCollapsed ? (
            <div className="panel__inner">
              {queryError ? (
                <div className="panel__toast" role="alert">
                  {queryError}
                </div>
              ) : null}
              <div className="panel__header">
                <h2>{copy.queryTitle}</h2>
                <button
                  className="panel__execute"
                  type="button"
                  onClick={handleExecute}
                >
                  {copy.execute}
                </button>
              </div>
              <label className="field field--full">
                <span>{copy.queryLabel}</span>
                <textarea
                  value={queryText}
                  placeholder={copy.queryPlaceholder}
                  onChange={(event) => setQueryText(event.target.value)}
                  rows={6}
                  dir="ltr"
                />
              </label>
              <div className="panel__results">
                <h3>{copy.resultsTitle}</h3>
                {queryResult.columns.length ? (
                  <div className="panel__table">
                    <table dir="ltr">
                      <thead>
                        <tr>
                          {queryResult.columns.map((column) => (
                            <th key={column}>{column}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {queryResult.rows.map((row, index) => (
                          <tr key={`${row[0] ?? 'row'}-${index}`}>
                            {row.map((value, cellIndex) => (
                              <td key={`${index}-${cellIndex}`}>
                                {value === null ? 'null' : String(value)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="panel__empty">{copy.emptyResults}</p>
                )}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
};

export default App;
