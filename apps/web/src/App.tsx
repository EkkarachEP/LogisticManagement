import { NavLink, Route, Routes } from 'react-router';
import { useI18n } from './i18n';
import { PlanPage } from './pages/PlanPage';
import { HistoryPage } from './pages/HistoryPage';
import { ReportPage } from './pages/ReportPage';
import { DataPage } from './pages/DataPage';

export function App() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">{t('appTitle')}</div>
        <nav className="nav">
          <NavLink to="/" end>
            {t('navPlan')}
          </NavLink>
          <NavLink to="/history">{t('navHistory')}</NavLink>
          <NavLink to="/report">{t('navReport')}</NavLink>
          <NavLink to="/data">{t('navData')}</NavLink>
        </nav>
        <button type="button" className="btn-ghost" onClick={() => setLang(lang === 'th' ? 'en' : 'th')}>
          {t('switchLang')}
        </button>
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<PlanPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryPage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/data" element={<DataPage />} />
        </Routes>
      </main>
    </div>
  );
}
