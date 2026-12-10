import React, { useState, useEffect } from "react";

// Referencia base: Lunes 23 de noviembre de 2026 = Semana Tipo B (HO: Lun, Mar, Mié)
const DEFAULT_REF_MONDAY = new Date(2026, 10, 23);

const DAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAYS_FULL = [
  "Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"
];
const MONTHS_ES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

// Por defecto: Tipo B = Lun(1), Mar(2), Mié(3) | Tipo A = Jue(4), Vie(5)
const DEFAULT_CONFIG = {
  A: [4, 5],
  B: [1, 2, 3],
};

function getMonday(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseInputDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function getWeekType(date, anchor) {
  const monday = getMonday(date);
  const anchorMonday = parseInputDate(anchor.mondayKey) || DEFAULT_REF_MONDAY;
  const diffMs = monday.getTime() - anchorMonday.getTime();
  const diffWeeks = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000));
  const isEven = Math.abs(diffWeeks) % 2 === 0;
  if (anchor.type === "B") return isEven ? "B" : "A";
  return isEven ? "A" : "B";
}

function getDayStatus(date, config, overrides, anchor) {
  const key = formatKey(date);
  if (overrides[key]) return overrides[key]; // "HO" | "OFICINA" | "LIBRE"

  const dayOfWeek = date.getDay(); // 0=Dom, 1=Lun ... 6=Sáb
  if (dayOfWeek === 0 || dayOfWeek === 6) return "FINDE";

  const weekType = getWeekType(date, anchor);
  return config[weekType].includes(dayOfWeek) ? "HO" : "OFICINA";
}

export default function App() {
  const today = new Date();
  const [viewDate, setViewDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [config, setConfig] = useState(() => {
    const saved = localStorage.getItem("ho_config_v1");
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });
  const [anchor, setAnchor] = useState(() => {
    const saved = localStorage.getItem("ho_anchor_v1");
    return saved
      ? JSON.parse(saved)
      : { mondayKey: formatKey(DEFAULT_REF_MONDAY), type: "B" };
  });
  const [overrides, setOverrides] = useState(() => {
    const saved = localStorage.getItem("ho_overrides_v1");
    return saved ? JSON.parse(saved) : {};
  });
  const [showSettings, setShowSettings] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [highlightedKey, setHighlightedKey] = useState(null);

  useEffect(() => {
    localStorage.setItem("ho_config_v1", JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem("ho_anchor_v1", JSON.stringify(anchor));
  }, [anchor]);

  useEffect(() => {
    localStorage.setItem("ho_overrides_v1", JSON.stringify(overrides));
  }, [overrides]);

  const todayStatus = getDayStatus(today, config, overrides, anchor);
  const todayWeekType = getWeekType(today, anchor);

  const setCurrentWeekType = (newType) => {
    const thisMonday = getMonday(today);
    setAnchor({
      mondayKey: formatKey(thisMonday),
      type: newType,
    });
  };

  const statusMeta = {
    HO: {
      emoji: "🏠✨",
      label: "Home Office",
      sub: "¡Día de trabajar cómoda desde casa!",
      bg: "linear-gradient(135deg, #FFD6E8 0%, #E8D5FF 100%)",
      accent: "#9B4DCA",
    },
    OFICINA: {
      emoji: "🏢💼",
      label: "Oficina",
      sub: "Hoy toca ir presencial.",
      bg: "linear-gradient(135deg, #D4F1FF 0%, #E2E8FF 100%)",
      accent: "#3B7A9E",
    },
    LIBRE: {
      emoji: "🌸🎀",
      label: "Día Libre / Festivo",
      sub: "Marcado manualmente como descanso.",
      bg: "linear-gradient(135deg, #FFF0D6 0%, #FFD6E8 100%)",
      accent: "#C06C84",
    },
    FINDE: {
      emoji: "🛋️☁️",
      label: "Fin de semana",
      sub: "A descansar y recargar pila.",
      bg: "linear-gradient(135deg, #F3E8FF 0%, #E0F2FE 100%)",
      accent: "#7E57C2",
    },
  };

  const currentHero = statusMeta[todayStatus];

  // Resultado de búsqueda
  const searchedDate = parseInputDate(searchInput);
  const searchedStatus = searchedDate
    ? getDayStatus(searchedDate, config, overrides, anchor)
    : null;
  const searchedWeekType = searchedDate
    ? getWeekType(searchedDate, anchor)
    : null;

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    const parsed = parseInputDate(val);
    if (parsed) {
      setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
      setHighlightedKey(formatKey(parsed));
    } else {
      setHighlightedKey(null);
    }
  };

  const clearSearch = () => {
    setSearchInput("");
    setHighlightedKey(null);
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  // Construcción de días del mes actual en vista
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset =
    firstDayOfMonth.getDay() === 0 ? 6 : firstDayOfMonth.getDay() - 1;

  const calendarCells = [];
  for (let i = 0; i < startOffset; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(new Date(year, month, d));
  }

  // Tocar un día cicla excepciones: Automático -> HO -> Oficina -> Libre -> Automático
  const cycleOverride = (date) => {
    const key = formatKey(date);
    const current = overrides[key];
    const nextMap = {
      undefined: "HO",
      HO: "OFICINA",
      OFICINA: "LIBRE",
      LIBRE: undefined,
    };
    const nextVal = nextMap[current];
    setOverrides((prev) => {
      const copy = { ...prev };
      if (!nextVal) delete copy[key];
      else copy[key] = nextVal;
      return copy;
    });
  };

  const toggleConfigDay = (weekType, dayNum) => {
    setConfig((prev) => {
      const exists = prev[weekType].includes(dayNum);
      const updated = exists
        ? prev[weekType].filter((d) => d !== dayNum)
        : [...prev[weekType], dayNum].sort();
      return { ...prev, [weekType]: updated };
    });
  };

  const changeMonth = (delta) => {
    setViewDate(new Date(year, month + delta, 1));
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');

        * {
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }
        html, body, #root {
          margin: 0;
          padding: 0;
          width: 100%;
          max-width: 100vw;
          overflow-x: hidden;
          font-family: 'Montserrat', sans-serif;
          background: linear-gradient(180deg, #FFF5FA 0%, #F5F0FF 50%, #F0F9FF 100%);
          min-height: 100vh;
          color: #4A3B52;
        }
        .app-shell {
          width: 100%;
          max-width: 440px;
          margin: 0 auto;
          padding: max(16px, env(safe-area-inset-top)) 12px 32px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
        }
        .title {
          font-family: 'Playfair Display', serif;
          font-size: 22px;
          margin: 0;
          color: #5C3D6E;
        }
        .icon-btn {
          background: #FFFFFF;
          border: 1.5px solid #F3D9FA;
          border-radius: 14px;
          padding: 8px 12px;
          font-size: 13px;
          font-weight: 600;
          color: #7E57C2;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(155, 77, 202, 0.08);
        }
        .hero-card {
          width: 100%;
          border-radius: 24px;
          padding: 20px 18px;
          margin-bottom: 14px;
          text-align: center;
          box-shadow: 0 10px 25px rgba(155, 77, 202, 0.12);
        }
        .week-pill {
          display: inline-block;
          background: rgba(255, 255, 255, 0.78);
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 8px;
        }
        .hero-status {
          font-family: 'Playfair Display', serif;
          font-size: 26px;
          margin: 4px 0;
        }
        .hero-sub {
          margin: 0;
          font-size: 13px;
          opacity: 0.85;
        }
        .search-card {
          width: 100%;
          background: rgba(255, 255, 255, 0.92);
          border-radius: 22px;
          padding: 14px;
          margin-bottom: 14px;
          border: 1.5px solid #F3D9FA;
          box-shadow: 0 6px 18px rgba(155, 77, 202, 0.06);
        }
        .search-label {
          font-size: 12px;
          font-weight: 700;
          color: #5C3D6E;
          margin-bottom: 8px;
          display: block;
          text-align: center;
        }
        .search-row {
          display: flex;
          gap: 8px;
          align-items: center;
          width: 100%;
        }
        .date-input {
          flex: 1;
          width: 100%;
          min-width: 0;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 500;
          color: #4A3B52;
          background: #FAF5FF;
          border: 1.5px solid #EBD8F5;
          border-radius: 14px;
          padding: 10px 12px;
          outline: none;
        }
        .date-input:focus {
          border-color: #C084FC;
        }
        .clear-btn {
          background: #FFE8F3;
          border: none;
          border-radius: 12px;
          padding: 10px 12px;
          font-size: 12px;
          font-weight: 600;
          color: #A63A72;
          cursor: pointer;
          flex-shrink: 0;
        }
        .search-result {
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }
        .search-result-date {
          font-size: 12px;
          font-weight: 600;
          opacity: 0.85;
        }
        .search-result-status {
          font-family: 'Playfair Display', serif;
          font-size: 18px;
          font-weight: 700;
          margin-top: 2px;
        }
        .cal-card {
          width: 100%;
          background: rgba(255, 255, 255, 0.92);
          border-radius: 24px;
          padding: 16px 10px;
          box-shadow: 0 8px 24px rgba(126, 87, 194, 0.08);
          border: 1px solid #F6E6FF;
        }
        .cal-nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          padding: 0 4px;
        }
        .cal-month {
          font-family: 'Playfair Display', serif;
          font-size: 18px;
          font-weight: 700;
          color: #5C3D6E;
        }
        .nav-btn {
          background: #F9F0FF;
          border: none;
          width: 34px;
          height: 34px;
          border-radius: 12px;
          font-size: 16px;
          color: #7E57C2;
          cursor: pointer;
        }
        .grid-7 {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 4px;
          text-align: center;
          width: 100%;
        }
        .dow {
          font-size: 11px;
          font-weight: 600;
          color: #9A86A4;
          padding-bottom: 6px;
        }
        .day-cell {
          width: 100%;
          min-width: 0;
          aspect-ratio: 1 / 1.12;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          border: 2px solid transparent;
          position: relative;
          transition: transform 0.1s ease;
        }
        .day-cell:active { transform: scale(0.94); }
        .day-HO { background: #FFE2F0; color: #9C2F6B; }
        .day-OFICINA { background: #DFF3FF; color: #2B6B8C; }
        .day-LIBRE { background: #FFF2CC; color: #9C6B19; }
        .day-FINDE { background: #F6F3F9; color: #A698B0; }
        .day-today {
          border-color: #9B4DCA;
          box-shadow: 0 0 0 2px rgba(155, 77, 202, 0.2);
        }
        .day-searched {
          border-color: #EC4899;
          box-shadow: 0 0 0 2px rgba(236, 72, 153, 0.25);
        }
        .day-emoji { font-size: 11px; margin-top: 1px; line-height: 1; }
        .override-dot {
          position: absolute;
          top: 3px;
          right: 4px;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #9B4DCA;
        }
        .legend {
          display: flex;
          justify-content: center;
          gap: 12px;
          margin-top: 14px;
          font-size: 11px;
          color: #7A6985;
          flex-wrap: wrap;
        }
        .hint {
          text-align: center;
          font-size: 11px;
          color: #9A86A4;
          margin-top: 8px;
          line-height: 1.4;
        }
        .settings-card {
          width: 100%;
          background: #FFFFFF;
          border-radius: 22px;
          padding: 16px;
          margin-bottom: 14px;
          border: 1.5px solid #F3D9FA;
          box-shadow: 0 6px 18px rgba(155, 77, 202, 0.08);
        }
        .chip-row {
          display: flex;
          gap: 6px;
          margin: 8px 0 12px;
        }
        .day-chip {
          flex: 1;
          padding: 8px 0;
          border-radius: 12px;
          border: 1.5px solid #EBD8F5;
          background: #FAF7FC;
          font-size: 12px;
          font-weight: 600;
          color: #7A6985;
          cursor: pointer;
        }
        .day-chip.active {
          background: #FFD6E8;
          border-color: #E58CB8;
          color: #8C255A;
        }
        .week-toggle-row {
          display: flex;
          gap: 8px;
          margin: 8px 0 14px;
        }
        .week-toggle-btn {
          flex: 1;
          padding: 9px 0;
          border-radius: 12px;
          border: 1.5px solid #EBD8F5;
          background: #FAF7FC;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          color: #7A6985;
          cursor: pointer;
        }
        .week-toggle-btn.active {
          background: linear-gradient(135deg, #EC4899 0%, #A855F7 100%);
          border-color: transparent;
          color: #FFFFFF;
        }
      `}</style>

      <div className="app-shell">
        <div className="header">
          <h1 className="title">Mi Home Office ✨</h1>
          <button
            className="icon-btn"
            onClick={() => setShowSettings((s) => !s)}
          >
            {showSettings ? "Listo ✓" : "⚙️ Patrón"}
          </button>
        </div>

        {showSettings && (
          <div className="settings-card">
            <div style={{ fontSize: 13, fontWeight: 700, color: "#5C3D6E" }}>
              ¿Qué tipo de semana es esta?
            </div>
            <div style={{ fontSize: 11, color: "#8C7A96", marginTop: 2 }}>
              El resto del calendario se alterna automáticamente
            </div>
            <div className="week-toggle-row">
              {["B", "A"].map((type) => (
                <button
                  key={type}
                  className={`week-toggle-btn ${todayWeekType === type ? "active" : ""}`}
                  onClick={() => setCurrentWeekType(type)}
                >
                  Esta semana es Tipo {type}
                </button>
              ))}
            </div>

            <div style={{ fontSize: 13, fontWeight: 700, color: "#5C3D6E", borderTop: "1px solid #F3D9FA", paddingTop: 12 }}>
              Días de Home Office por semana
            </div>

            {["B", "A"].map((type) => (
              <div key={type} style={{ marginTop: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>
                  Semana Tipo {type}:
                </div>
                <div className="chip-row">
                  {[1, 2, 3, 4, 5].map((dayNum) => {
                    const active = config[type].includes(dayNum);
                    return (
                      <button
                        key={dayNum}
                        className={`day-chip ${active ? "active" : ""}`}
                        onClick={() => toggleConfigDay(type, dayNum)}
                      >
                        {DAYS_SHORT[dayNum - 1]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="hero-card" style={{ background: currentHero.bg }}>
          <span className="week-pill" style={{ color: currentHero.accent }}>
            Semana Tipo {todayWeekType} · {today.getDate()} de{" "}
            {MONTHS_ES[today.getMonth()]}
          </span>
          <div className="hero-status" style={{ color: currentHero.accent }}>
            {currentHero.emoji} {currentHero.label}
          </div>
          <p className="hero-sub">{currentHero.sub}</p>
        </div>

        <div className="search-card">
          <label className="search-label" htmlFor="date-search">
            🔍 Consultar una fecha
          </label>
          <div className="search-row">
            <input
              id="date-search"
              type="date"
              className="date-input"
              value={searchInput}
              onChange={handleSearchChange}
            />
            {searchInput && (
              <button className="clear-btn" onClick={clearSearch}>
                Limpiar
              </button>
            )}
          </div>

          {searchedDate && searchedStatus && (
            <div
              className="search-result"
              style={{
                background: statusMeta[searchedStatus].bg,
                color: statusMeta[searchedStatus].accent,
              }}
            >
              <div>
                <div className="search-result-date">
                  {DAYS_FULL[searchedDate.getDay()]} {searchedDate.getDate()} de{" "}
                  {MONTHS_ES[searchedDate.getMonth()]} {searchedDate.getFullYear()} ·
                  Semana {searchedWeekType}
                </div>
                <div className="search-result-status">
                  {statusMeta[searchedStatus].emoji}{" "}
                  {statusMeta[searchedStatus].label}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="cal-card">
          <div className="cal-nav">
            <button className="nav-btn" onClick={() => changeMonth(-1)}>
              ‹
            </button>
            <div className="cal-month">
              {MONTHS_ES[month]} {year}
            </div>
            <button className="nav-btn" onClick={() => changeMonth(1)}>
              ›
            </button>
          </div>

          <div className="grid-7">
            {DAYS_SHORT.map((d) => (
              <div key={d} className="dow">
                {d}
              </div>
            ))}

            {calendarCells.map((date, idx) => {
              if (!date) return <div key={`empty-${idx}`} />;
              const key = formatKey(date);
              const status = getDayStatus(date, config, overrides, anchor);
              const isToday = key === formatKey(today);
              const isSearched = key === highlightedKey;
              const hasOverride = Boolean(overrides[key]);
              const emojiMap = {
                HO: "🏠",
                OFICINA: "🏢",
                LIBRE: "🌸",
                FINDE: "",
              };

              return (
                <div
                  key={key}
                  className={`day-cell day-${status} ${
                    isToday ? "day-today" : ""
                  } ${isSearched ? "day-searched" : ""}`}
                  onClick={() => cycleOverride(date)}
                >
                  {hasOverride && <span className="override-dot" />}
                  <span>{date.getDate()}</span>
                  <span className="day-emoji">{emojiMap[status]}</span>
                </div>
              );
            })}
          </div>

          <div className="legend">
            <span>🏠 Home Office</span>
            <span>🏢 Oficina</span>
            <span>🌸 Libre/Festivo</span>
          </div>
          <div className="hint">
            Toca cualquier día para cambiarlo manualmente (festivos o cambios)
          </div>
        </div>
      </div>
    </>
  );
}