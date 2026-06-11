import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';

// ─── Auth Context ─────────────────────────────────────────────────────────────
const AuthContext = createContext(null);
const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
function useAuth() { return useContext(AuthContext); }

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('userToken'));
  const [isAdmin, setIsAdmin] = useState(!!localStorage.getItem('adminToken'));

  const loginUser = async (username, password) => {
    const res = await fetch(API + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('userToken', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const loginAdmin = async (username, password) => {
    const res = await fetch(API + '/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('adminToken', data.token);
    setIsAdmin(true);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('userToken');
    localStorage.removeItem('adminToken');
    setToken(null);
    setUser(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, loginUser, loginAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

function authFetch(url, token, opts = {}) {
  return fetch(API + url, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      ...(opts.headers || {})
    }
  });
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = {
  page: { minHeight: '100vh', background: '#0a0a0f', color: '#f0ede8', fontFamily: "'Courier New', monospace" },
  card: { background: '#12121a', border: '1px solid #2a2a3a', borderRadius: '12px', padding: '2rem' },
  input: { width: '100%', padding: '0.75rem 1rem', background: '#1a1a26', border: '1px solid #2a2a3a', borderRadius: '8px', color: '#f0ede8' },
  btn: { padding: '0.75rem 2rem', background: 'linear-gradient(135deg,#00e5a0,#00b8d9)', border: 'none', borderRadius: '8px' },
  btnGhost: { padding: '0.75rem 2rem', background: 'transparent', border: '1px solid #00e5a0', borderRadius: '8px', color: '#00e5a0' },
  accent: '#00e5a0',
  err: { color: '#ff6b6b' }
};

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar() {
  const { token, isAdmin, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  const adminMode = loc.pathname.startsWith('/admin');
  const { isInstallable, isInstalled, install } = usePWAInstall();

  return (
    <nav style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between' }}>
      <Link to="/">Chance Wance</Link>

      <div style={{ display: 'flex', gap: '1rem' }}>
        {!adminMode && (
          <>
            <Link to="/draw">Live Draw</Link>
            <Link to="/winners">Winners</Link>
          </>
        )}

        {token && !adminMode && (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/buy-tokens">Buy</Link>
            <button onClick={() => { logout(); nav('/'); }}>Logout</button>
          </>
        )}

        {!token && !isAdmin && !adminMode && (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}

        <Link to="/admin">Admin</Link>
      </div>
    </nav>
  );
}

// ─── PWA Hook ────────────────────────────────────────────────────────────────
function usePWAInstall() {
  const [deferred, setDeferred] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferred(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === 'accepted') setIsInstalled(true);
    setDeferred(null);
  };

  return { isInstallable, isInstalled, install };
}

// ─── Home Page ───────────────────────────────────────────────────────────────
function HomePage() {
  const [draw, setDraw] = useState(null);

  useEffect(() => {
    fetch(API + '/draws/current')
      .then(r => r.json())
      .then(d => setDraw(d.draw))
      .catch(() => {});
  }, []);

  return (
    <div style={S.page}>
      <h1>Chance Wance</h1>
      {draw && <p>{draw.prize_name}</p>}
    </div>
  );
}

// ─── Register ────────────────────────────────────────────────────────────────
function RegisterPage() {
  const nav = useNavigate();
  const { loginUser } = useAuth();

  const [form, setForm] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API + '/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loginUser(form.username, form.password);
      nav('/dashboard');
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div style={S.page}>
      <form onSubmit={handle}>
        <input placeholder="username" onChange={e => setForm({ ...form, username: e.target.value })} />
        <input type="password" placeholder="password" onChange={e => setForm({ ...form, password: e.target.value })} />
        {err && <p style={S.err}>{err}</p>}
        <button>Register</button>
      </form>
    </div>
  );
}

// ─── Login ───────────────────────────────────────────────────────────────────
function LoginPage() {
  const nav = useNavigate();
  const { loginUser } = useAuth();

  const [form, setForm] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    try {
      await loginUser(form.username, form.password);
      nav('/dashboard');
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div style={S.page}>
      <form onSubmit={handle}>
        <input onChange={e => setForm({ ...form, username: e.target.value })} />
        <input type="password" onChange={e => setForm({ ...form, password: e.target.value })} />
        {err && <p style={S.err}>{err}</p>}
        <button>Login</button>
      </form>
    </div>
  );
}

// ─── Dashboard (FIXED DEPENDENCIES) ──────────────────────────────────────────
function DashboardPage() {
  const { token } = useAuth();
  const nav = useNavigate();

  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!token) return nav('/login');

    authFetch('/users/dashboard/stats', token)
      .then(r => r.json())
      .then(d => setStats(d.stats));
  }, [token, nav]);

  return (
    <div style={S.page}>
      <h1>Dashboard</h1>
      {stats && <pre>{JSON.stringify(stats, null, 2)}</pre>}
    </div>
  );
}

// ─── Admin Login (FIXED) ─────────────────────────────────────────────────────
function AdminLoginPage() {
  const { loginAdmin, isAdmin } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (isAdmin) nav('/admin/dashboard');
  }, [isAdmin, nav]);

  return <div style={S.page}>Admin Login</div>;
}

// ─── Admin Dashboard (FIXED) ────────────────────────────────────────────────
function AdminDashboard() {
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const adminToken = localStorage.getItem('adminToken');

  useEffect(() => {
    if (!isAdmin) nav('/admin');
  }, [isAdmin, nav]);

  return <div style={S.page}>Admin Panel</div>;
}

// ─── App Root ───────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/admin" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}