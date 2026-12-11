import { Outlet, useLocation } from 'react-router-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import './styles/app.css';

const BASE_TITLE = 'Agentic Loop';
const SHOW_MIGRATION_BANNER = import.meta.env.VITE_SHOW_MIGRATION_BANNER === 'true';
const TITLES: Record<string, string> = {
  '/': 'Agentic Loop · Build with Copilot, run with Foundry',
  '/scenarios': 'Industry scenarios',
  '/workshop': 'Start a technical workshop',
  '/playbooks': 'Playbooks',
  '/skills': 'Skills catalog',
  '/concepts/agentic-loop': 'The Agentic Loop',
  '/concepts/agents': 'Agents',
  '/concepts/skills': 'Skills',
  '/concepts/tools': 'Tools',
  '/concepts/agent-harness': 'Agent Harness',
  '/concepts/platform': 'Reference architecture',
  '/concepts/platform/overview': 'Reference architecture',
  '/concepts/platform/architecture': 'Reference architecture',
  '/concepts/platform/foundry': 'Microsoft Foundry',
  '/concepts/platform/azure': 'Azure',
};

export default function App() {
  const migrationBannerRef = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const [previousPath, setPreviousPath] = useState(location.pathname);
  if (previousPath !== location.pathname) {
    setPreviousPath(location.pathname);
    setMobileOpen(false);
  }

  useLayoutEffect(() => {
    const banner = migrationBannerRef.current;
    if (!banner) return;
    const root = document.documentElement;
    const updateHeight = () => {
      root.style.setProperty('--migration-banner-height', `${banner.getBoundingClientRect().height}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(banner);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--migration-banner-height');
    };
  }, []);

  // Scroll to top on every navigation.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Set a per-route document title for known static routes. Dynamic detail
  // pages set their own title via useEffect, so we skip unknown paths here.
  useEffect(() => {
    const title = TITLES[location.pathname];
    if (title) {
      document.title = title === TITLES['/'] ? title : `${title} · ${BASE_TITLE}`;
    }
  }, [location.pathname]);

  return (
    <>
      {SHOW_MIGRATION_BANNER && (
        <section className="migration-banner" aria-label="Site relocation notice" ref={migrationBannerRef}>
          <p><strong>We've moved!</strong> Our new home is aka.ms/agentic-loop. Please update your bookmark.</p>
          <a className="migration-banner-link" href="https://aka.ms/agentic-loop">Go to the new site</a>
        </section>
      )}
      <div className={`app-shell ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}>
        <button
          className="mobile-menu-btn"
          type="button"
          onClick={() => setMobileOpen(v => !v)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          <span className="mobile-menu-bar" />
          <span className="mobile-menu-bar" />
          <span className="mobile-menu-bar" />
        </button>
        {mobileOpen && <div className="sidebar-scrim" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </>
  );
}
