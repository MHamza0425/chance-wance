import React, { useState, useEffect, createContext, useContext, useCallback, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';

// ─── Theme Context ────────────────────────────────────────────────────────────
const ThemeContext = createContext(null);
function useTheme() { return useContext(ThemeContext); }

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('cw_theme');
    if (saved) return saved;
    return 'system';
  });

  const resolved = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : theme;

  useEffect(() => {
    localStorage.setItem('cw_theme', theme);
    document.documentElement.setAttribute('data-theme', resolved);
  }, [theme, resolved]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (theme === 'system') document.documentElement.setAttribute('data-theme', mq.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme, resolved }}>{children}</ThemeContext.Provider>;
}

// ─── Auth Context ─────────────────────────────────────────────────────────────
const AuthContext = createContext(null);
const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
function useAuth() { return useContext(AuthContext); }

function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [token, setToken]   = useState(() => localStorage.getItem('cw_user_token'));
  const [isAdmin, setIsAdmin] = useState(() => !!localStorage.getItem('cw_admin_token'));

  useEffect(() => {
    if (token) {
      fetch(API + '/auth/me', { headers: { Authorization: 'Bearer ' + token } })
        .then(r => r.json()).then(d => { if (d.user) setUser(d.user); })
        .catch(() => {});
    }
  }, []);

  const loginUser = async (username, password) => {
    const res  = await fetch(API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('cw_user_token', data.token);
    setToken(data.token); setUser(data.user);
    return data;
  };

  const loginAdmin = async (username, password) => {
    const res  = await fetch(API + '/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('cw_admin_token', data.token);
    setIsAdmin(true); return data;
  };

  const logout = () => {
    localStorage.removeItem('cw_user_token'); localStorage.removeItem('cw_admin_token');
    setToken(null); setUser(null); setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, loginUser, loginAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

function authFetch(url, tok, opts = {}) {
  return fetch(API + url, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, ...(opts.headers || {}) } });
}

// ─── PWA Install Hook ─────────────────────────────────────────────────────────
function usePWAInstall() {
  const [prompt, setPrompt]         = useState(null);
  const [isInstallable, setInstallable] = useState(false);
  const [isInstalled, setInstalled]   = useState(
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
  );

  useEffect(() => {
    const h = (e) => { e.preventDefault(); setPrompt(e); setInstallable(true); };
    window.addEventListener('beforeinstallprompt', h);
    window.addEventListener('appinstalled', () => { setInstalled(true); setInstallable(false); });
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setPrompt(null); setInstallable(false);
  };

  return { isInstallable, isInstalled, install };
}

// ─── CSS Variables injected via JS (theme-aware) ─────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      :root, [data-theme="dark"] {
        --bg:       #0a0a0f;
        --bg2:      #12121a;
        --bg3:      #1a1a26;
        --border:   #2a2a3a;
        --text:     #f0ede8;
        --text2:    #aaa;
        --text3:    #666;
        --accent:   #00e5a0;
        --accent2:  #00b8d9;
        --danger:   #ff4444;
        --warn:     #f59e0b;
        --card-shadow: 0 4px 24px rgba(0,0,0,0.4);
      }
      [data-theme="light"] {
        --bg:       #f4f6fb;
        --bg2:      #ffffff;
        --bg3:      #e8ecf4;
        --border:   #d0d7e8;
        --text:     #1a1a2e;
        --text2:    #555;
        --text3:    #999;
        --accent:   #00b87a;
        --accent2:  #0099bb;
        --danger:   #e03131;
        --warn:     #e07b00;
        --card-shadow: 0 2px 16px rgba(0,0,0,0.1);
      }
      * { margin:0; padding:0; box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
      html { font-size:16px; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        background: var(--bg); color: var(--text);
        transition: background 0.3s, color 0.3s;
        overscroll-behavior: none;
      }
      a { color: inherit; text-decoration: none; }
      button { font-family: inherit; }
      input, textarea, select {
        font-family: inherit;
        background: var(--bg3); border: 1px solid var(--border);
        color: var(--text); border-radius: 10px;
        padding: 0.75rem 1rem; font-size: 1rem; outline: none;
        width: 100%; box-sizing: border-box;
        transition: border-color 0.2s;
      }
      input:focus, textarea:focus { border-color: var(--accent); }
      ::-webkit-scrollbar { width: 4px; }
      ::-webkit-scrollbar-track { background: var(--bg); }
      ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
      @keyframes fadeIn  { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
      @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:.5} }
      @keyframes spin    { to { transform: rotate(360deg); } }
      @keyframes slideUp { from{transform:translateY(100%);opacity:0} to{transform:none;opacity:1} }
      .page-enter { animation: fadeIn 0.3s ease; }
      .spin { animation: spin 1s linear infinite; }
      .pulse { animation: pulse 2s infinite; }
    `}</style>
  );
}

// ─── Reusable Components ──────────────────────────────────────────────────────
function Btn({ children, onClick, variant='primary', size='md', full, disabled, style={}, type='button' }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
    border: 'none', borderRadius: '12px', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all 0.2s', opacity: disabled ? 0.6 : 1, width: full ? '100%' : undefined,
    fontFamily: 'inherit', letterSpacing: '0.02em', whiteSpace: 'nowrap',
  };
  const sizes = { sm: { padding: '0.4rem 0.9rem', fontSize: '0.82rem' }, md: { padding: '0.75rem 1.5rem', fontSize: '0.95rem' }, lg: { padding: '1rem 2rem', fontSize: '1.05rem' } };
  const variants = {
    primary: { background: 'linear-gradient(135deg,var(--accent),var(--accent2))', color: '#0a0a0f' },
    ghost:   { background: 'transparent', border: '1.5px solid var(--accent)', color: 'var(--accent)' },
    danger:  { background: 'var(--danger)', color: '#fff' },
    success: { background: 'var(--accent)', color: '#0a0a0f' },
    purple:  { background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff' },
    dark:    { background: 'var(--bg3)', color: 'var(--text)', border: '1px solid var(--border)' },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...base, ...sizes[size], ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

function Card({ children, style={}, glass }) {
  return (
    <div style={{
      background: glass ? 'rgba(255,255,255,0.03)' : 'var(--bg2)',
      border: '1px solid var(--border)', borderRadius: '16px',
      boxShadow: 'var(--card-shadow)', ...style
    }}>
      {children}
    </div>
  );
}

function Input({ label, error, ...props }) {
  return (
    <div style={{ marginBottom: '1rem' }}>
      {label && <label style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--text2)', fontSize: '0.82rem', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</label>}
      <input {...props} style={{ background: 'var(--bg3)', border: error ? '1.5px solid var(--danger)' : '1px solid var(--border)', color: 'var(--text)', borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '1rem', outline: 'none', width: '100%', boxSizing: 'border-box', transition: 'border-color 0.2s' }} />
      {error && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.3rem' }}>{error}</p>}
    </div>
  );
}

function Spinner() {
  return <div className="spin" style={{ width: '20px', height: '20px', border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', display: 'inline-block' }} />;
}

function Badge({ children, color = 'var(--accent)' }) {
  return <span style={{ background: color + '20', color, padding: '3px 10px', borderRadius: '99px', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{children}</span>;
}

function Alert({ children, type = 'success' }) {
  const colors = { success: 'var(--accent)', error: 'var(--danger)', warn: 'var(--warn)', info: 'var(--accent2)' };
  const c = colors[type];
  return <div style={{ background: c + '15', border: '1px solid ' + c + '40', borderRadius: '10px', padding: '0.9rem 1rem', color: c, fontSize: '0.9rem', marginBottom: '1rem' }}>{children}</div>;
}

// Payment info
const PAY = {
  easypaisa: { number: '0340-0012245', name: 'Muhammad Hamza', color: '#00a651', bg: '#00a65110', label: 'EasyPaisa' },
  jazzcash:  { number: '0311-1009964', name: 'Muhammad Hamza', color: '#ed1c24', bg: '#ed1c2410', label: 'JazzCash'  },
};

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar() {
  const { token, isAdmin, logout } = useAuth();
  const { theme, setTheme, resolved } = useTheme();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const nav  = useNavigate();
  const loc  = useLocation();
  const [menuOpen, setMenu] = useState(false);
  const adminMode = loc.pathname.startsWith('/admin');

  useEffect(() => { setMenu(false); }, [loc.pathname]);

  const NavLink = ({ to, children }) => (
    <Link to={to} style={{ color: loc.pathname === to ? 'var(--accent)' : 'var(--text2)', fontWeight: loc.pathname === to ? '700' : '400', fontSize: '0.95rem', padding: '0.5rem 0', display: 'block', transition: 'color 0.2s' }}>
      {children}
    </Link>
  );

  const themeIcon = resolved === 'dark' ? '🌙' : '☀️';
  const nextTheme = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';

  return (
    <>
      <nav style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '0 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px', position: 'sticky', top: 0, zIndex: 200, boxShadow: '0 1px 12px rgba(0,0,0,0.15)' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg,var(--accent),var(--accent2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '0.8rem', color: '#0a0a0f', flexShrink: 0 }}>CW</div>
          <span style={{ fontWeight: '900', fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
            <span style={{ color: 'var(--accent)' }}>Chance</span>
            <span style={{ color: 'var(--text)' }}> Wance</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', '@media(max-width:768px)': { display: 'none' } }} className="desktop-nav">
          {!adminMode && (
            <>
              <Link to="/draw"    style={{ color: 'var(--text2)', fontSize: '0.9rem', transition: 'color 0.2s' }}>Live Draw</Link>
              <Link to="/winners" style={{ color: 'var(--text2)', fontSize: '0.9rem', transition: 'color 0.2s' }}>Winners</Link>
              <Link to="/help"    style={{ color: 'var(--text2)', fontSize: '0.9rem', transition: 'color 0.2s' }}>Help</Link>
            </>
          )}
          {token && !adminMode && (
            <>
              <Link to="/dashboard"  style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Dashboard</Link>
              <Btn size="sm" onClick={() => nav('/buy-tokens')}>Buy Tokens</Btn>
              <Btn size="sm" variant="ghost" onClick={() => { logout(); nav('/'); }}>Logout</Btn>
            </>
          )}
          {!token && !isAdmin && !adminMode && (
            <>
              <Link to="/login"    style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Login</Link>
              <Btn size="sm" onClick={() => nav('/register')}>Register</Btn>
            </>
          )}
          {isAdmin && adminMode && <Btn size="sm" variant="danger" onClick={() => { logout(); nav('/'); }}>Logout</Btn>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Theme toggle */}
          <button onClick={() => setTheme(nextTheme)} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: '8px', width: '36px', height: '36px', cursor: 'pointer', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={"Theme: " + theme}>
            {themeIcon}
          </button>

          {/* Install button */}
          {isInstallable && !isInstalled && (
            <button onClick={install} style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: '700', fontSize: '0.8rem', padding: '0.4rem 0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              ⬇ Install
            </button>
          )}
          {isInstalled && <span style={{ fontSize: '0.75rem', color: 'var(--accent)', background: 'var(--accent)20', padding: '3px 8px', borderRadius: '99px' }}>✓ App</span>}

          {/* Hamburger */}
          <button onClick={() => setMenu(!menuOpen)} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: '8px', width: '36px', height: '36px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <span style={{ width: '16px', height: '2px', background: menuOpen ? 'var(--accent)' : 'var(--text)', borderRadius: '2px', transition: 'all 0.2s', transform: menuOpen ? 'rotate(45deg) translate(4px,4px)' : 'none' }} />
            <span style={{ width: '16px', height: '2px', background: menuOpen ? 'transparent' : 'var(--text)', borderRadius: '2px', transition: 'all 0.2s' }} />
            <span style={{ width: '16px', height: '2px', background: menuOpen ? 'var(--accent)' : 'var(--text)', borderRadius: '2px', transition: 'all 0.2s', transform: menuOpen ? 'rotate(-45deg) translate(4px,-4px)' : 'none' }} />
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {menuOpen && (
        <div style={{ position: 'fixed', top: '60px', left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 199 }} onClick={() => setMenu(false)}>
          <div onClick={e => e.stopPropagation()} style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '1.5rem', animation: 'slideUp 0.25s ease', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'grid', gap: '0.25rem' }}>
              {!adminMode && (
                <>
                  <NavLink to="/">Home</NavLink>
                  <NavLink to="/draw">Live Draw</NavLink>
                  <NavLink to="/winners">Winners</NavLink>
                  <NavLink to="/help">Help</NavLink>
                  <NavLink to="/feedback">Feedback</NavLink>
                  <NavLink to="/contact">Contact</NavLink>
                  <NavLink to="/terms">Terms</NavLink>
                </>
              )}
              {token && !adminMode && (
                <>
                  <div style={{ height: '1px', background: 'var(--border)', margin: '0.5rem 0' }} />
                  <NavLink to="/dashboard">Dashboard</NavLink>
                  <NavLink to="/buy-tokens">Buy Tokens</NavLink>
                  <NavLink to="/settings">Settings</NavLink>
                  <button onClick={() => { logout(); nav('/'); }} style={{ color: 'var(--danger)', background: 'none', border: 'none', textAlign: 'left', padding: '0.5rem 0', fontSize: '0.95rem', cursor: 'pointer', fontFamily: 'inherit' }}>Logout</button>
                </>
              )}
              {!token && !isAdmin && !adminMode && (
                <>
                  <div style={{ height: '1px', background: 'var(--border)', margin: '0.5rem 0' }} />
                  <NavLink to="/login">Login</NavLink>
                  <NavLink to="/register">Register</NavLink>
                </>
              )}
              {isAdmin && adminMode && (
                <button onClick={() => { logout(); nav('/'); }} style={{ color: 'var(--danger)', background: 'none', border: 'none', textAlign: 'left', padding: '0.5rem 0', fontSize: '0.95rem', cursor: 'pointer' }}>Logout</button>
              )}
              <div style={{ height: '1px', background: 'var(--border)', margin: '0.5rem 0' }} />
              <Link to="/admin" style={{ color: 'var(--text3)', fontSize: '0.8rem', padding: '0.25rem 0' }}>Admin Panel</Link>
            </div>
            {/* Theme row */}
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--bg3)', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text2)' }}>Theme</span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {['light','dark','system'].map(t => (
                  <button key={t} onClick={() => setTheme(t)} style={{ padding: '0.3rem 0.7rem', borderRadius: '6px', border: '1px solid var(--border)', background: theme === t ? 'var(--accent)' : 'var(--bg2)', color: theme === t ? '#0a0a0f' : 'var(--text2)', fontSize: '0.75rem', fontWeight: '600', cursor: 'pointer', textTransform: 'capitalize' }}>
                    {t === 'light' ? '☀️' : t === 'dark' ? '🌙' : '🔄'} {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Install Banner ───────────────────────────────────────────────────────────
function InstallBanner() {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(!!localStorage.getItem('cw_banner_dismissed'));
  if (!isInstallable || isInstalled || dismissed) return null;
  return (
    <div style={{ background: 'linear-gradient(135deg,#7c3aed15,#a855f715)', border: '1px solid #7c3aed40', borderRadius: '14px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', margin: '0 0 1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <span style={{ fontSize: '2rem' }}>📱</span>
        <div>
          <div style={{ fontWeight: '700', marginBottom: '0.15rem' }}>Install Chance Wance</div>
          <div style={{ color: 'var(--text2)', fontSize: '0.82rem' }}>Add to home screen — works offline!</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <Btn variant="purple" size="sm" onClick={install}>Install Now</Btn>
        <button onClick={() => { setDismissed(true); localStorage.setItem('cw_banner_dismissed','1'); }} style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text3)', cursor: 'pointer', padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}>✕</button>
      </div>
    </div>
  );
}

// ─── HomePage ─────────────────────────────────────────────────────────────────
function HomePage() {
  const [draw, setDraw]       = useState(null);
  const [winners, setWinners] = useState([]);
  const nav = useNavigate();

  useEffect(() => {
    fetch(API + '/draws/current').then(r => r.json()).then(d => setDraw(d.draw)).catch(() => {});
    fetch(API + '/winners/all').then(r => r.json()).then(d => setWinners((d.winners || []).slice(0, 3))).catch(() => {});
  }, []);

  const pct = draw ? Math.round((draw.tokens_sold / draw.total_tokens) * 100) : 0;

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', padding: 'clamp(3rem,8vw,6rem) 1.25rem 2.5rem', background: 'radial-gradient(ellipse at 50% 0%, var(--accent)10 0%, transparent 65%)' }}>
        <div style={{ fontSize: '0.72rem', letterSpacing: '0.3em', color: 'var(--accent)', marginBottom: '0.75rem', textTransform: 'uppercase', fontWeight: '700' }}>Pakistan's #1 Lucky Draw</div>
        <h1 style={{ fontSize: 'clamp(2rem,7vw,4.5rem)', fontWeight: '900', lineHeight: 1.08, margin: '0 0 1.25rem', letterSpacing: '-0.02em' }}>
          Buy a Token.<br />
          <span style={{ background: 'linear-gradient(135deg,var(--accent),var(--accent2))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Change Your Luck.</span>
        </h1>
        <p style={{ color: 'var(--text2)', fontSize: 'clamp(0.95rem,2.5vw,1.1rem)', maxWidth: '480px', margin: '0 auto 2rem', lineHeight: 1.6 }}>
          Each token costs <strong style={{ color: 'var(--text)' }}>Rs. 100</strong>. Only <strong style={{ color: 'var(--accent)' }}>400 tokens</strong> per draw. One winner takes it all.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Btn size="lg" onClick={() => nav('/buy-tokens')}>🎟 Buy Token — Rs. 100</Btn>
          <Btn size="lg" variant="ghost" onClick={() => nav('/draw')}>View Live Draw</Btn>
        </div>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 1.25rem 4rem' }}>
        <InstallBanner />

        {/* Live draw card */}
        {draw && (
          <Card style={{ padding: '1.5rem', marginBottom: '2.5rem', border: '1px solid var(--accent)25', background: 'linear-gradient(135deg,var(--bg2),var(--bg3)10)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--accent)', letterSpacing: '0.15em', marginBottom: '0.35rem', fontWeight: '700' }}>🔴 LIVE DRAW</div>
                <h2 style={{ fontSize: 'clamp(1.2rem,3vw,1.6rem)', fontWeight: '800', marginBottom: '0.2rem' }}>{draw.prize_name}</h2>
                <p style={{ color: 'var(--text2)', fontSize: '0.875rem' }}>{draw.prize_specs}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 'clamp(1.8rem,4vw,2.5rem)', fontWeight: '900', color: 'var(--accent)', lineHeight: 1 }}>{draw.tokens_remaining}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text3)' }}>tokens left</div>
              </div>
            </div>
            <div style={{ margin: '1.25rem 0 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text3)', marginBottom: '0.4rem' }}>
                <span>{draw.tokens_sold} sold</span><span>{pct}% full</span>
              </div>
              <div style={{ background: 'var(--bg3)', borderRadius: '99px', height: '8px' }}>
                <div style={{ width: pct + '%', background: 'linear-gradient(90deg,var(--accent),var(--accent2))', borderRadius: '99px', height: '8px', transition: 'width 0.5s' }} />
              </div>
            </div>
            <Btn full onClick={() => nav('/buy-tokens')}>Enter the Draw</Btn>
          </Card>
        )}

        {/* How it works */}
        <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: '800', marginBottom: '1.5rem', textAlign: 'center' }}>How It Works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '1rem', marginBottom: '3rem' }}>
          {[
            { n: '01', title: 'Register', desc: 'Create your free account in seconds', icon: '👤' },
            { n: '02', title: 'Buy Token', desc: 'Pay Rs. 100 via EasyPaisa or JazzCash', icon: '💳' },
            { n: '03', title: 'Upload Proof', desc: 'Send your payment screenshot', icon: '📸' },
            { n: '04', title: 'Win Prize', desc: 'Draw held when 400 tokens sell out', icon: '🏆' },
          ].map(s => (
            <Card key={s.n} style={{ padding: '1.25rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{s.icon}</div>
              <div style={{ fontWeight: '800', marginBottom: '0.3rem', color: 'var(--accent)', fontSize: '0.9rem' }}>{s.title}</div>
              <div style={{ color: 'var(--text2)', fontSize: '0.82rem', lineHeight: 1.5 }}>{s.desc}</div>
            </Card>
          ))}
        </div>

        {/* Payment methods */}
        <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: '800', marginBottom: '1.25rem', textAlign: 'center' }}>Payment Methods</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '3rem' }}>
          {Object.entries(PAY).map(([k, v]) => (
            <Card key={k} style={{ padding: '1.25rem', textAlign: 'center', background: v.bg, border: '1px solid ' + v.color + '30' }}>
              <div style={{ fontWeight: '900', color: v.color, fontSize: '0.9rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{v.label}</div>
              <div style={{ fontSize: 'clamp(0.95rem,2vw,1.1rem)', fontWeight: '700', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>{v.number}</div>
              <div style={{ color: 'var(--text2)', fontSize: '0.82rem' }}>{v.name}</div>
            </Card>
          ))}
        </div>

        {/* Recent winners */}
        {winners.length > 0 && (
          <>
            <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: '800', marginBottom: '1.25rem', textAlign: 'center' }}>🏆 Recent Winners</h2>
            {winners.map((w, i) => (
              <Card key={i} style={{ padding: '1rem 1.25rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg,var(--accent),var(--accent2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', color: '#0a0a0f', flexShrink: 0 }}>{(w.full_name || '?')[0].toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>{w.full_name}</div>
                    <div style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>{w.city} · {w.token_number}</div>
                  </div>
                </div>
                <Badge>{w.prize_name}</Badge>
              </Card>
            ))}
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <Link to="/winners" style={{ color: 'var(--accent)', fontSize: '0.9rem', fontWeight: '600' }}>View all winners →</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Register ─────────────────────────────────────────────────────────────────
function RegisterPage() {
  const { loginUser } = useAuth();
  const nav = useNavigate();
  const [f, setF]         = useState({ username: '', email: '', password: '', phone: '', full_name: '', city: '' });
  const [err, setErr]     = useState('');
  const [loading, setLoading] = useState(false);

  const upd = k => e => setF({ ...f, [k]: e.target.value });

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try {
      const res  = await fetch(API + '/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (data.errors && data.errors[0]?.msg) || 'Registration failed');
      await loginUser(f.username, f.password);
      nav('/dashboard');
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.25rem' }}>
      <Card style={{ width: '100%', maxWidth: '480px', padding: '2rem' }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '0.25rem' }}>Create Account</h2>
        <p style={{ color: 'var(--text2)', marginBottom: '1.75rem', fontSize: '0.9rem' }}>Join Chance Wance and start winning</p>
        <form onSubmit={handle}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1rem' }}>
            <Input label="Full Name" placeholder="Ali Hassan" required value={f.full_name} onChange={upd('full_name')} />
            <Input label="Username"  placeholder="alihassan"  required value={f.username}  onChange={upd('username')} />
          </div>
          <Input label="Email" type="email" placeholder="ali@email.com" required value={f.email} onChange={upd('email')} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1rem' }}>
            <Input label="Phone" placeholder="03001234567" required value={f.phone} onChange={upd('phone')} />
            <Input label="City"  placeholder="Lahore"       value={f.city}  onChange={upd('city')} />
          </div>
          <Input label="Password" type="password" placeholder="Min 6 characters" required value={f.password} onChange={upd('password')} />
          {err && <Alert type="error">{err}</Alert>}
          <Btn type="submit" full disabled={loading}>{loading ? <><Spinner /> Creating...</> : 'Create Account'}</Btn>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1.25rem', color: 'var(--text2)', fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--accent)', fontWeight: '600' }}>Login</Link>
        </p>
      </Card>
    </div>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────
function LoginPage() {
  const { loginUser } = useAuth();
  const nav = useNavigate();
  const [f, setF]         = useState({ username: '', password: '' });
  const [err, setErr]     = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try { await loginUser(f.username, f.password); nav('/dashboard'); }
    catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.25rem' }}>
      <Card style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '0.25rem' }}>Welcome Back</h2>
        <p style={{ color: 'var(--text2)', marginBottom: '1.75rem', fontSize: '0.9rem' }}>Login to your account</p>
        <form onSubmit={handle}>
          <Input label="Username" placeholder="your username" required value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
          <Input label="Password" type="password" placeholder="••••••••" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
          {err && <Alert type="error">{err}</Alert>}
          <Btn type="submit" full disabled={loading}>{loading ? <><Spinner /> Logging in...</> : 'Login'}</Btn>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1.25rem', color: 'var(--text2)', fontSize: '0.9rem' }}>
          New here? <Link to="/register" style={{ color: 'var(--accent)', fontWeight: '600' }}>Create account</Link>
        </p>
      </Card>
    </div>
  );
}

// ─── Buy Tokens (Step Flow) ───────────────────────────────────────────────────
function BuyTokensPage() {
  const { token } = useAuth();
  const nav       = useNavigate();
  const [step, setStep]   = useState(1);
  const [qty, setQty]     = useState(1);
  const [method, setMethod] = useState('easypaisa');
  const [txId, setTxId]   = useState('');
  const [sender, setSender] = useState('');
  const [file, setFile]   = useState(null);
  const [err, setErr]     = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied]   = useState('');

  if (!token) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <Card style={{ padding: '2.5rem', textAlign: 'center', maxWidth: '340px', width: '100%' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
        <h3 style={{ marginBottom: '0.5rem' }}>Login Required</h3>
        <p style={{ color: 'var(--text2)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Please login to buy tokens</p>
        <Btn full onClick={() => nav('/login')}>Login Now</Btn>
      </Card>
    </div>
  );

  const copy = (text, key) => {
    navigator.clipboard.writeText(text.replace(/-/g, '')).then(() => { setCopied(key); setTimeout(() => setCopied(''), 2000); });
  };

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try {
      const fd = new FormData();
      fd.append('token_quantity', qty); fd.append('payment_method', method);
      fd.append('transaction_id', txId); fd.append('sender_number', sender);
      if (file) fd.append('screenshot', file);
      const res  = await fetch(API + '/payments/submit', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setSuccess('Payment submitted! Admin will approve within a few hours. Your tokens will be assigned automatically.');
      setStep(4);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  const info = PAY[method];
  const steps = ['Quantity', 'Method', 'Pay', 'Done'];

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '520px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '0.25rem' }}>Buy Tokens</h1>
        <p style={{ color: 'var(--text2)', marginBottom: '1.75rem', fontSize: '0.875rem' }}>Rs. 100 per token · Max 10 tokens per user</p>

        {/* Step indicator */}
        <div style={{ display: 'flex', marginBottom: '2rem', gap: '0' }}>
          {steps.map((s, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {i > 0 && <div style={{ flex: 1, height: '2px', background: step > i ? 'var(--accent)' : 'var(--border)', transition: 'background 0.3s' }} />}
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: step > i ? 'var(--accent)' : step === i + 1 ? 'var(--accent)30' : 'var(--bg3)', border: step >= i + 1 ? '2px solid var(--accent)' : '2px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: '700', color: step > i ? '#0a0a0f' : 'var(--text2)', flexShrink: 0, transition: 'all 0.3s', margin: '0 auto' }}>
                  {step > i ? '✓' : i + 1}
                </div>
                {i < steps.length - 1 && <div style={{ flex: 1, height: '2px', background: step > i + 1 ? 'var(--accent)' : 'var(--border)', transition: 'background 0.3s' }} />}
              </div>
              <div style={{ fontSize: '0.7rem', color: step === i + 1 ? 'var(--accent)' : 'var(--text3)', marginTop: '0.3rem', fontWeight: step === i + 1 ? '700' : '400' }}>{s}</div>
            </div>
          ))}
        </div>

        {/* Step 1: Quantity */}
        {step === 1 && (
          <Card style={{ padding: '2rem', textAlign: 'center' }}>
            <h3 style={{ marginBottom: '1.5rem', fontWeight: '700' }}>How many tokens?</h3>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2rem', marginBottom: '1.5rem' }}>
              <button onClick={() => setQty(Math.max(1, qty - 1))} style={{ width: '44px', height: '44px', borderRadius: '50%', border: '2px solid var(--accent)', background: 'transparent', color: 'var(--accent)', fontSize: '1.4rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700' }}>−</button>
              <div>
                <div style={{ fontSize: '3.5rem', fontWeight: '900', color: 'var(--accent)', lineHeight: 1 }}>{qty}</div>
                <div style={{ color: 'var(--text2)', fontSize: '0.85rem' }}>token{qty > 1 ? 's' : ''}</div>
              </div>
              <button onClick={() => setQty(Math.min(10, qty + 1))} style={{ width: '44px', height: '44px', borderRadius: '50%', border: 'none', background: 'linear-gradient(135deg,var(--accent),var(--accent2))', color: '#0a0a0f', fontSize: '1.4rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700' }}>+</button>
            </div>
            <div style={{ background: 'var(--bg3)', borderRadius: '12px', padding: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text2)', marginBottom: '0.25rem' }}>Total Amount</div>
              <div style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--accent)' }}>Rs. {qty * 100}</div>
            </div>
            <Btn full size="lg" onClick={() => setStep(2)}>Continue →</Btn>
          </Card>
        )}

        {/* Step 2: Payment method */}
        {step === 2 && (
          <Card style={{ padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.25rem', fontWeight: '700' }}>Choose Payment Method</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              {Object.entries(PAY).map(([k, v]) => (
                <button key={k} onClick={() => setMethod(k)} style={{ padding: '1.25rem', border: method === k ? '2px solid ' + v.color : '1px solid var(--border)', borderRadius: '12px', background: method === k ? v.bg : 'var(--bg3)', color: method === k ? v.color : 'var(--text2)', fontWeight: '800', cursor: 'pointer', fontSize: '1rem', transition: 'all 0.2s', fontFamily: 'inherit' }}>
                  {v.label}
                </button>
              ))}
            </div>
            <div style={{ background: 'var(--bg3)', borderRadius: '12px', padding: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginBottom: '0.2rem' }}>You will pay to</div>
                <div style={{ fontWeight: '700', fontSize: '1rem' }}>{PAY[method].name}</div>
                <div style={{ color: PAY[method].color, fontWeight: '700', letterSpacing: '0.05em' }}>{PAY[method].number}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text3)' }}>Amount</div>
                <div style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--accent)' }}>Rs. {qty * 100}</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Btn variant="dark" onClick={() => setStep(1)}>← Back</Btn>
              <Btn onClick={() => setStep(3)}>Proceed →</Btn>
            </div>
          </Card>
        )}

        {/* Step 3: Payment instructions + form */}
        {step === 3 && (
          <div>
            <Card style={{ padding: '1.5rem', marginBottom: '1rem', background: info.bg, border: '1px solid ' + info.color + '40' }}>
              <div style={{ fontSize: '0.7rem', color: info.color, letterSpacing: '0.12em', fontWeight: '700', marginBottom: '0.75rem' }}>SEND Rs. {qty * 100} TO</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginBottom: '0.15rem' }}>Account Number</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '700', color: info.color, letterSpacing: '0.06em' }}>{info.number}</div>
                </div>
                <Btn size="sm" variant="dark" onClick={() => copy(info.number, 'num')}>{copied === 'num' ? '✓ Copied' : 'Copy'}</Btn>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginBottom: '0.15rem' }}>Account Name</div>
                  <div style={{ fontWeight: '700' }}>{info.name}</div>
                </div>
                <Btn size="sm" variant="dark" onClick={() => copy(info.name, 'name')}>{copied === 'name' ? '✓ Copied' : 'Copy'}</Btn>
              </div>
              <div style={{ background: info.color + '15', borderRadius: '8px', padding: '0.7rem', fontSize: '0.82rem', color: info.color, fontWeight: '600' }}>
                ⚠ Send exactly Rs. {qty * 100} and save the transaction ID
              </div>
            </Card>

            <Card style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1.25rem', fontWeight: '700' }}>Confirm Payment</h3>
              <form onSubmit={submit}>
                <Input label="Transaction ID" placeholder="e.g. EP123456789" required value={txId} onChange={e => setTxId(e.target.value)} />
                <Input label="Your Phone Number" placeholder="03001234567" required value={sender} onChange={e => setSender(e.target.value)} />
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--text2)', fontSize: '0.82rem', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Screenshot (Recommended)</label>
                  <input type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} />
                  {file && <div style={{ marginTop: '0.35rem', color: 'var(--accent)', fontSize: '0.8rem' }}>✓ {file.name}</div>}
                </div>
                {err && <Alert type="error">{err}</Alert>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <Btn variant="dark" type="button" onClick={() => setStep(2)}>← Back</Btn>
                  <Btn type="submit" disabled={loading}>{loading ? <><Spinner /> Submitting...</> : 'Submit Payment'}</Btn>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Step 4: Success */}
        {step === 4 && (
          <Card style={{ padding: '2.5rem', textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.75rem', color: 'var(--accent)' }}>Payment Submitted!</h3>
            <p style={{ color: 'var(--text2)', marginBottom: '2rem', lineHeight: 1.6, fontSize: '0.9rem' }}>
              Your payment is under review. Tokens will be assigned within a few hours after admin approval.
            </p>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <Btn full onClick={() => nav('/dashboard')}>View Dashboard</Btn>
              <Btn full variant="ghost" onClick={() => { setStep(1); setTxId(''); setSender(''); setFile(null); setErr(''); }}>Buy More Tokens</Btn>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function DashboardPage() {
  const { token } = useAuth();
  const nav = useNavigate();
  const [stats, setStats]       = useState(null);
  const [tokens, setTokens]     = useState([]);
  const [payments, setPayments] = useState([]);
  const [tab, setTab]           = useState('tokens');
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!token) { nav('/login'); return; }
    Promise.all([
      authFetch('/users/dashboard/stats', token).then(r => r.json()),
      authFetch('/tokens/my-tokens', token).then(r => r.json()),
      authFetch('/payments/history', token).then(r => r.json()),
    ]).then(([s, t, p]) => {
      setStats(s.stats); setTokens(t.tokens || []); setPayments(p.payments || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const statusColor = s => ({ approved: 'var(--accent)', pending: 'var(--warn)', rejected: 'var(--danger)' }[s] || 'var(--text3)');

  if (loading) return <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '1.5rem' }}>My Dashboard</h1>

        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
            {[
              { label: 'My Tokens', value: stats.total_tokens, color: 'var(--accent)', icon: '🎟' },
              { label: 'Total Spent', value: 'Rs.' + (stats.total_spent || 0), color: 'var(--text)', icon: '💰' },
              { label: 'Payments', value: stats.total_payments, color: 'var(--accent2)', icon: '📋' },
              { label: 'Pending', value: stats.pending_payments, color: 'var(--warn)', icon: '⏳' },
            ].map(st => (
              <Card key={st.label} style={{ padding: '1.1rem' }}>
                <div style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>{st.icon}</div>
                <div style={{ fontSize: '1.6rem', fontWeight: '900', color: st.color, lineHeight: 1 }}>{st.value}</div>
                <div style={{ color: 'var(--text2)', fontSize: '0.78rem', marginTop: '0.2rem' }}>{st.label}</div>
              </Card>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: '1.25rem' }}>
          {['tokens', 'payments'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '0.75rem', background: 'none', border: 'none', borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent', color: tab === t ? 'var(--accent)' : 'var(--text2)', cursor: 'pointer', fontWeight: tab === t ? '700' : '400', textTransform: 'capitalize', fontFamily: 'inherit', fontSize: '0.9rem', transition: 'all 0.2s' }}>
              {t === 'tokens' ? '🎟 My Tokens' : '💳 Payments'}
            </button>
          ))}
        </div>

        {tab === 'tokens' && (
          tokens.length === 0
            ? <Card style={{ padding: '3rem', textAlign: 'center', color: 'var(--text2)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🎟</div>
                No tokens yet. <Link to="/buy-tokens" style={{ color: 'var(--accent)', fontWeight: '600' }}>Buy your first token!</Link>
              </Card>
            : tokens.map(t => (
                <Card key={t.id} style={{ padding: '1rem 1.25rem', marginBottom: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: '700', fontFamily: 'monospace', fontSize: '1rem', color: 'var(--accent)' }}>{t.token_number}</div>
                    <div style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>{t.prize_name || 'Redmi 13C'}</div>
                  </div>
                  {t.is_winner ? <Badge color="var(--accent)">WINNER 🏆</Badge> : <Badge color="var(--text3)">In Draw</Badge>}
                </Card>
              ))
        )}

        {tab === 'payments' && (
          payments.length === 0
            ? <Card style={{ padding: '3rem', textAlign: 'center', color: 'var(--text2)' }}>No payment history</Card>
            : payments.map(p => (
                <Card key={p.id} style={{ padding: '1rem 1.25rem', marginBottom: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: '700' }}>Rs. {p.amount} · {p.token_quantity} token{p.token_quantity > 1 ? 's' : ''}</div>
                    <div style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>{p.transaction_id || 'N/A'} · {new Date(p.created_at).toLocaleDateString()}</div>
                  </div>
                  <Badge color={statusColor(p.status)}>{p.status}</Badge>
                </Card>
              ))
        )}

        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <Btn onClick={() => nav('/buy-tokens')}>Buy More Tokens</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── Draw Page ────────────────────────────────────────────────────────────────
function DrawPage() {
  const [draw, setDraw]       = useState(null);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();

  useEffect(() => {
    fetch(API + '/draws/current').then(r => r.json()).then(d => { setDraw(d.draw); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;
  if (!draw)   return <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}><div style={{ textAlign: 'center', color: 'var(--text2)' }}>No active draw right now.</div></div>;

  const pct   = Math.round((draw.tokens_sold / draw.total_tokens) * 100);
  const slots = Array.from({ length: draw.total_tokens }, (_, i) => i < draw.tokens_sold);
  const cols  = draw.total_tokens <= 40 ? 8 : draw.total_tokens <= 100 ? 10 : 20;

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', color: 'var(--accent)', marginBottom: '0.5rem', fontWeight: '700' }}>🔴 LIVE NOW</div>
          <h1 style={{ fontSize: 'clamp(1.5rem,4vw,2.2rem)', fontWeight: '900', marginBottom: '0.4rem' }}>{draw.title}</h1>
          <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Prize: <strong style={{ color: 'var(--text)' }}>{draw.prize_name}</strong> · {draw.prize_specs}</p>
        </div>

        <Card style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '1.5rem', textAlign: 'center' }}>
            {[
              { label: 'Sold', value: draw.tokens_sold, color: 'var(--accent)' },
              { label: 'Remaining', value: draw.tokens_remaining, color: 'var(--warn)' },
              { label: 'Price', value: 'Rs.' + draw.token_price, color: 'var(--text)' },
            ].map(s => (
              <div key={s.label}>
                <div style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: '900', color: s.color }}>{s.value}</div>
                <div style={{ color: 'var(--text3)', fontSize: '0.75rem' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + cols + ',1fr)', gap: '3px', marginBottom: '1.25rem' }}>
            {slots.map((sold, i) => (
              <div key={i} title={'Token ' + (i + 1)} style={{ aspectRatio: '1', borderRadius: '4px', background: sold ? 'linear-gradient(135deg,var(--accent),var(--accent2))' : 'var(--bg3)', border: sold ? 'none' : '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: draw.total_tokens > 100 ? '0' : '0.5rem', color: sold ? '#0a0a0f' : 'var(--text3)', fontWeight: '700' }}>
                {draw.total_tokens <= 100 ? i + 1 : ''}
              </div>
            ))}
          </div>

          <div style={{ background: 'var(--bg3)', borderRadius: '99px', height: '10px', marginBottom: '0.4rem' }}>
            <div style={{ width: pct + '%', background: 'linear-gradient(90deg,var(--accent),var(--accent2))', borderRadius: '99px', height: '10px', transition: 'width 0.5s' }} />
          </div>
          <div style={{ textAlign: 'center', color: 'var(--text3)', fontSize: '0.82rem' }}>{pct}% full · {draw.tokens_remaining} spots left</div>
        </Card>

        <Btn full size="lg" onClick={() => nav('/buy-tokens')} disabled={draw.is_sold_out}>
          {draw.is_sold_out ? 'Draw Closed' : 'Join the Draw — Rs.' + draw.token_price}
        </Btn>
      </div>
    </div>
  );
}

// ─── Winners Page ─────────────────────────────────────────────────────────────
function WinnersPage() {
  const [winners, setWinners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(API + '/winners/all').then(r => r.json()).then(d => { setWinners(d.winners || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', color: 'var(--accent)', marginBottom: '0.5rem', fontWeight: '700' }}>HALL OF FAME</div>
          <h1 style={{ fontSize: 'clamp(1.5rem,4vw,2.2rem)', fontWeight: '900' }}>🏆 Winners</h1>
        </div>
        {loading && <div style={{ textAlign: 'center' }}><Spinner /></div>}
        {!loading && winners.length === 0 && (
          <Card style={{ padding: '4rem', textAlign: 'center', color: 'var(--text2)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏆</div>
            No winners announced yet. Be the first!
          </Card>
        )}
        {winners.map((w, i) => (
          <Card key={i} style={{ padding: '1.1rem 1.25rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'linear-gradient(135deg,var(--accent),var(--accent2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '1.1rem', color: '#0a0a0f', flexShrink: 0 }}>
                {(w.full_name || '?')[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: '700' }}>{w.full_name}</div>
                <div style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>{w.city} · {w.token_number}</div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem' }}>{w.prize_name}</div>
              <div style={{ color: 'var(--text3)', fontSize: '0.78rem' }}>{w.title}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── Help Page ────────────────────────────────────────────────────────────────
function HelpPage() {
  const [open, setOpen] = useState(null);
  const faqs = [
    { q: 'How do I buy a token?', a: 'Register an account, go to Buy Tokens, select quantity, send payment via EasyPaisa or JazzCash to Muhammad Hamza (0340-0012245 / 0311-1009964), then submit your transaction ID and screenshot.' },
    { q: 'How long does approval take?', a: 'Admin reviews payments within a few hours. You will see your tokens in your dashboard once approved.' },
    { q: 'How many tokens can I buy?', a: 'You can buy up to 10 tokens per draw. Each token costs Rs. 100.' },
    { q: 'When is the draw held?', a: 'The lucky draw is held automatically when all 400 tokens are sold out.' },
    { q: 'How will I know if I win?', a: 'Winners are announced on the Winners page. Your token will be marked as "WINNER" in your dashboard.' },
    { q: 'Is my payment secure?', a: 'Yes. We only ask for your transaction ID to verify. We never store your payment passwords or PIN.' },
    { q: 'Can I get a refund?', a: 'Tokens are non-refundable once approved. Please make sure before purchasing.' },
    { q: 'How do I install the app?', a: 'On Chrome/Edge, click the Install button in the navbar or address bar. On Android, tap the menu and select "Add to Home Screen".' },
  ];

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>Help & FAQ</h1>
        <p style={{ color: 'var(--text2)', marginBottom: '2rem', fontSize: '0.9rem' }}>Answers to common questions</p>
        {faqs.map((faq, i) => (
          <Card key={i} style={{ marginBottom: '0.65rem', overflow: 'hidden' }}>
            <button onClick={() => setOpen(open === i ? null : i)} style={{ width: '100%', padding: '1rem 1.25rem', background: 'none', border: 'none', color: 'var(--text)', textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', fontFamily: 'inherit', fontWeight: '600', fontSize: '0.95rem' }}>
              {faq.q}
              <span style={{ color: 'var(--accent)', fontSize: '1.2rem', flexShrink: 0, transform: open === i ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s' }}>+</span>
            </button>
            {open === i && <div style={{ padding: '0 1.25rem 1rem', color: 'var(--text2)', fontSize: '0.9rem', lineHeight: 1.65, borderTop: '1px solid var(--border)' }}>{faq.a}</div>}
          </Card>
        ))}
        <Card style={{ padding: '1.5rem', marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text2)', marginBottom: '1rem', fontSize: '0.9rem' }}>Still have questions?</p>
          <Link to="/contact"><Btn variant="ghost">Contact Support</Btn></Link>
        </Card>
      </div>
    </div>
  );
}

// ─── Contact Page ─────────────────────────────────────────────────────────────
function ContactPage() {
  const [f, setF]       = useState({ name: '', subject: '', message: '' });
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault(); setLoading(true); setStatus('');
    // Store contact message via backend (no email exposed in frontend)
    setTimeout(() => {
      setStatus('success');
      setF({ name: '', subject: '', message: '' });
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '560px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>Contact Us</h1>
        <p style={{ color: 'var(--text2)', marginBottom: '2rem', fontSize: '0.9rem' }}>We typically respond within 24 hours</p>
        <Card style={{ padding: '2rem' }}>
          {status === 'success' ? (
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
              <h3 style={{ marginBottom: '0.5rem', color: 'var(--accent)' }}>Message Sent!</h3>
              <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>We will get back to you soon.</p>
              <Btn style={{ marginTop: '1.5rem' }} variant="ghost" onClick={() => setStatus('')}>Send Another</Btn>
            </div>
          ) : (
            <form onSubmit={handle}>
              <Input label="Your Name" placeholder="Muhammad Ali" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
              <Input label="Subject" placeholder="e.g. Payment issue" required value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} />
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--text2)', fontSize: '0.82rem', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Message</label>
                <textarea rows={5} placeholder="Describe your issue..." required value={f.message} onChange={e => setF({ ...f, message: e.target.value })} style={{ resize: 'vertical' }} />
              </div>
              <Btn type="submit" full disabled={loading}>{loading ? <><Spinner /> Sending...</> : 'Send Message'}</Btn>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── Feedback Page ────────────────────────────────────────────────────────────
function FeedbackPage() {
  const [f, setF]         = useState({ name: '', rating: 5, message: '' });
  const [submitted, setSub] = useState(false);

  const handle = (e) => {
    e.preventDefault();
    setSub(true);
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '520px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>Feedback</h1>
        <p style={{ color: 'var(--text2)', marginBottom: '2rem', fontSize: '0.9rem' }}>Help us improve Chance Wance</p>
        <Card style={{ padding: '2rem' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🙏</div>
              <h3 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>Thank you!</h3>
              <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Your feedback helps us get better.</p>
            </div>
          ) : (
            <form onSubmit={handle}>
              <Input label="Your Name" placeholder="Muhammad Ali" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text2)', fontSize: '0.82rem', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Rating</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <button key={n} type="button" onClick={() => setF({ ...f, rating: n })} style={{ fontSize: '1.6rem', background: 'none', border: 'none', cursor: 'pointer', opacity: n <= f.rating ? 1 : 0.3, transition: 'opacity 0.15s' }}>⭐</button>
                  ))}
                </div>
              </div>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--text2)', fontSize: '0.82rem', fontWeight: '600', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Message</label>
                <textarea rows={4} placeholder="Share your experience..." required value={f.message} onChange={e => setF({ ...f, message: e.target.value })} style={{ resize: 'vertical' }} />
              </div>
              <Btn type="submit" full>Submit Feedback</Btn>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── Terms Page ───────────────────────────────────────────────────────────────
function TermsPage() {
  const sections = [
    { title: '1. Acceptance of Terms', body: 'By using Chance Wance, you agree to these terms. If you disagree, please do not use this platform.' },
    { title: '2. How It Works', body: 'Chance Wance is a token-based lucky draw platform. Users purchase tokens at Rs. 100 each. When all tokens in a draw are sold, a winner is randomly selected from token holders.' },
    { title: '3. Payments', body: 'All payments are made via EasyPaisa or JazzCash to Muhammad Hamza. Payments must be submitted with a valid transaction ID. Tokens are assigned only after admin verification.' },
    { title: '4. Refund Policy', body: 'All token purchases are final and non-refundable once approved. In case of duplicate payments, a refund will be processed within 3-5 business days.' },
    { title: '5. Fair Draw', body: 'The winner selection process is random and transparent. All valid token holders have equal chance of winning.' },
    { title: '6. User Responsibilities', body: 'Users must provide accurate information. Fraudulent payment submissions will result in permanent account suspension.' },
    { title: '7. Privacy', body: 'We collect only the information necessary to operate the platform. We do not sell or share your personal data with third parties.' },
    { title: '8. Changes', body: 'Chance Wance reserves the right to modify these terms at any time. Continued use of the platform constitutes acceptance of changes.' },
  ];

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>Terms & Conditions</h1>
        <p style={{ color: 'var(--text2)', marginBottom: '2rem', fontSize: '0.85rem' }}>Last updated: June 2024</p>
        {sections.map((s, i) => (
          <Card key={i} style={{ padding: '1.25rem 1.5rem', marginBottom: '0.75rem' }}>
            <h3 style={{ fontWeight: '700', marginBottom: '0.5rem', fontSize: '1rem' }}>{s.title}</h3>
            <p style={{ color: 'var(--text2)', fontSize: '0.875rem', lineHeight: 1.65 }}>{s.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── Settings Page ────────────────────────────────────────────────────────────
function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '560px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '2rem' }}>Settings</h1>

        <Card style={{ padding: '1.5rem', marginBottom: '1rem' }}>
          <h3 style={{ fontWeight: '700', marginBottom: '1.25rem', fontSize: '1rem', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.82rem' }}>Appearance</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.75rem' }}>
            {[
              { value: 'light', label: 'Light', icon: '☀️' },
              { value: 'dark',  label: 'Dark',  icon: '🌙' },
              { value: 'system',label: 'Auto',  icon: '🔄' },
            ].map(t => (
              <button key={t.value} onClick={() => setTheme(t.value)} style={{ padding: '1rem', borderRadius: '12px', border: theme === t.value ? '2px solid var(--accent)' : '1px solid var(--border)', background: theme === t.value ? 'var(--accent)15' : 'var(--bg3)', cursor: 'pointer', textAlign: 'center', fontFamily: 'inherit', transition: 'all 0.2s' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>{t.icon}</div>
                <div style={{ fontSize: '0.82rem', fontWeight: '700', color: theme === t.value ? 'var(--accent)' : 'var(--text2)' }}>{t.label}</div>
              </button>
            ))}
          </div>
        </Card>

        <Card style={{ padding: '1.5rem', marginBottom: '1rem' }}>
          <h3 style={{ fontWeight: '700', marginBottom: '1.25rem', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.82rem' }}>Account</h3>
          {user && <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--bg3)', borderRadius: '10px', fontSize: '0.9rem', color: 'var(--text2)' }}>Logged in as <strong style={{ color: 'var(--text)' }}>{user.username}</strong></div>}
          <Btn variant="danger" full onClick={() => { logout(); nav('/'); }}>Logout</Btn>
        </Card>

        <Card style={{ padding: '1.5rem' }}>
          <h3 style={{ fontWeight: '700', marginBottom: '1.25rem', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.82rem' }}>Links</h3>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {[['Help & FAQ', '/help'], ['Contact Us', '/contact'], ['Feedback', '/feedback'], ['Terms & Conditions', '/terms']].map(([label, path]) => (
              <Link key={path} to={path} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--bg3)', borderRadius: '10px', color: 'var(--text)', fontSize: '0.9rem', fontWeight: '500' }}>
                {label} <span style={{ color: 'var(--text3)' }}>→</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Admin Login ──────────────────────────────────────────────────────────────
function AdminLoginPage() {
  const { loginAdmin, isAdmin } = useAuth();
  const nav = useNavigate();
  const [f, setF]       = useState({ username: '', password: '' });
  const [err, setErr]   = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (isAdmin) nav('/admin/dashboard'); }, [isAdmin]);

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try { await loginAdmin(f.username, f.password); nav('/admin/dashboard'); }
    catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.25rem' }}>
      <Card style={{ width: '100%', maxWidth: '360px', padding: '2rem', border: '1px solid var(--accent)25' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg,var(--accent),var(--accent2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', color: '#0a0a0f', margin: '0 auto 0.75rem', fontSize: '1rem' }}>CW</div>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.2em', color: 'var(--accent)', marginBottom: '0.4rem', fontWeight: '700' }}>ADMIN ACCESS</div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '800' }}>Control Panel</h2>
        </div>
        <form onSubmit={handle}>
          <Input label="Username" placeholder="admin" required value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
          <Input label="Password" type="password" placeholder="••••••••" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
          {err && <Alert type="error">{err}</Alert>}
          <Btn type="submit" full disabled={loading}>{loading ? <><Spinner /> Logging in...</> : 'Login'}</Btn>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          <Link to="/" style={{ color: 'var(--text3)', fontSize: '0.85rem' }}>← Back to site</Link>
        </p>
      </Card>
    </div>
  );
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
function AdminDashboard() {
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const [stats, setStats]       = useState(null);
  const [payments, setPayments] = useState([]);
  const [msg, setMsg]           = useState('');
  const [loading, setLoading]   = useState(true);
  const adminToken = localStorage.getItem('cw_admin_token');

  useEffect(() => {
    if (!isAdmin) { nav('/admin'); return; }
    Promise.all([
      authFetch('/admin/dashboard/stats', adminToken).then(r => r.json()),
      authFetch('/admin/payments/requests', adminToken).then(r => r.json()),
    ]).then(([s, p]) => {
      setStats(s.stats); setPayments(p.payments || []); setLoading(false);
    }).catch(() => setLoading(false));
  }, [isAdmin]);

  const approve = async (id) => {
    const res = await authFetch('/admin/payments/' + id + '/approve', adminToken, { method: 'POST' });
    if (res.ok) {
      setMsg('Payment #' + id + ' approved!');
      setPayments(payments.filter(p => p.id !== id));
      setTimeout(() => setMsg(''), 3000);
    }
  };

  if (loading) return <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  return (
    <div className="page-enter" style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '1.5rem' }}>Admin Dashboard</h1>

        {msg && <Alert type="success">{msg}</Alert>}

        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
            {[
              { label: 'Total Users',  value: stats.total_users,      color: 'var(--accent)',  icon: '👥' },
              { label: 'Total Tokens', value: stats.total_tokens,     color: 'var(--accent2)', icon: '🎟' },
              { label: 'Revenue',      value: 'Rs.' + (stats.total_revenue || 0), color: 'var(--accent)', icon: '💰' },
              { label: 'Pending',      value: stats.pending_payments, color: 'var(--warn)',    icon: '⏳' },
            ].map(st => (
              <Card key={st.label} style={{ padding: '1.1rem' }}>
                <div style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>{st.icon}</div>
                <div style={{ fontSize: '1.6rem', fontWeight: '900', color: st.color, lineHeight: 1 }}>{st.value}</div>
                <div style={{ color: 'var(--text2)', fontSize: '0.78rem', marginTop: '0.2rem' }}>{st.label}</div>
              </Card>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Pending Approvals</h2>
          {payments.length > 0 && <Badge color="var(--warn)">{payments.length}</Badge>}
        </div>

        {payments.length === 0
          ? <Card style={{ padding: '3rem', textAlign: 'center', color: 'var(--text2)' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
              No pending payments
            </Card>
          : payments.map(p => (
              <Card key={p.id} style={{ padding: '1.1rem 1.25rem', marginBottom: '0.65rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontWeight: '700', marginBottom: '0.2rem' }}>{p.full_name} <span style={{ color: 'var(--text3)', fontWeight: '400', fontSize: '0.85rem' }}>({p.phone})</span></div>
                    <div style={{ color: 'var(--text2)', fontSize: '0.82rem', marginBottom: '0.15rem' }}>Rs. {p.amount} · {p.token_quantity} token{p.token_quantity > 1 ? 's' : ''} · {p.city}</div>
                    <div style={{ color: 'var(--text3)', fontSize: '0.78rem' }}>TxID: {p.transaction_id || 'N/A'} · {p.sender_number || 'N/A'}</div>
                    <div style={{ color: 'var(--text3)', fontSize: '0.75rem', marginTop: '0.15rem' }}>{new Date(p.created_at).toLocaleString()}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {p.screenshot_url && (
                      <a href={'http://localhost:5000' + p.screenshot_url} target="_blank" rel="noreferrer">
                        <Btn size="sm" variant="ghost">View</Btn>
                      </a>
                    )}
                    <Btn size="sm" variant="success" onClick={() => approve(p.id)}>✓ Approve</Btn>
                  </div>
                </div>
              </Card>
            ))
        }
      </div>
    </div>
  );
}

// ─── 404 Page ─────────────────────────────────────────────────────────────────
function NotFoundPage() {
  return (
    <div style={{ minHeight: '80vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
      <div>
        <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>404</div>
        <h2 style={{ marginBottom: '0.5rem', color: 'var(--accent)' }}>Page Not Found</h2>
        <p style={{ color: 'var(--text2)', marginBottom: '2rem' }}>This page does not exist.</p>
        <Link to="/"><Btn>Go Home</Btn></Link>
      </div>
    </div>
  );
}

// ─── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GlobalStyles />
        <Router>
          <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
            <Navbar />
            <Routes>
              <Route path="/"                element={<HomePage />} />
              <Route path="/register"        element={<RegisterPage />} />
              <Route path="/login"           element={<LoginPage />} />
              <Route path="/buy-tokens"      element={<BuyTokensPage />} />
              <Route path="/dashboard"       element={<DashboardPage />} />
              <Route path="/draw"            element={<DrawPage />} />
              <Route path="/winners"         element={<WinnersPage />} />
              <Route path="/help"            element={<HelpPage />} />
              <Route path="/contact"         element={<ContactPage />} />
              <Route path="/feedback"        element={<FeedbackPage />} />
              <Route path="/terms"           element={<TermsPage />} />
              <Route path="/settings"        element={<SettingsPage />} />
              <Route path="/admin"           element={<AdminLoginPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="*"               element={<NotFoundPage />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
