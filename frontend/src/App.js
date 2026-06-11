import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';

// ─── Auth Context ─────────────────────────────────────────────────────────────
const AuthContext = createContext(null);
const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
function useAuth() { return useContext(AuthContext); }

function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [token, setToken]   = useState(localStorage.getItem('userToken'));
  const [isAdmin, setIsAdmin] = useState(!!localStorage.getItem('adminToken'));

  const loginUser = async (username, password) => {
    const res  = await fetch(API + '/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('userToken', data.token);
    setToken(data.token); setUser(data.user);
    return data;
  };

  const loginAdmin = async (username, password) => {
    const res  = await fetch(API + '/admin/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('adminToken', data.token);
    setIsAdmin(true); return data;
  };

  const logout = () => {
    localStorage.removeItem('userToken'); localStorage.removeItem('adminToken');
    setToken(null); setUser(null); setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, loginUser, loginAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

function authFetch(url, token, opts = {}) {
  return fetch(API + url, { ...opts, headers: { 'Content-Type':'application/json', Authorization:'Bearer '+token, ...(opts.headers||{}) } });
}

// ─── PWA Install Hook ─────────────────────────────────────────────────────────
function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable]   = useState(false);
  const [isInstalled, setIsInstalled]       = useState(false);

  useEffect(() => {
    // Check if already installed (standalone mode)
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
      setIsInstalled(true);
    }

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true); setIsInstallable(false); setDeferredPrompt(null);
    });

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') { setIsInstalled(true); setIsInstallable(false); }
    setDeferredPrompt(null);
  };

  return { isInstallable, isInstalled, install };
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = {
  page:     { minHeight:'100vh', background:'#0a0a0f', color:'#f0ede8', fontFamily:"'Courier New', monospace" },
  card:     { background:'#12121a', border:'1px solid #2a2a3a', borderRadius:'12px', padding:'2rem' },
  input:    { width:'100%', padding:'0.75rem 1rem', background:'#1a1a26', border:'1px solid #2a2a3a', borderRadius:'8px', color:'#f0ede8', fontSize:'1rem', outline:'none', boxSizing:'border-box' },
  btn:      { padding:'0.75rem 2rem', background:'linear-gradient(135deg,#00e5a0,#00b8d9)', border:'none', borderRadius:'8px', color:'#0a0a0f', fontWeight:'bold', fontSize:'1rem', cursor:'pointer', letterSpacing:'0.05em' },
  btnGhost: { padding:'0.75rem 2rem', background:'transparent', border:'1px solid #00e5a0', borderRadius:'8px', color:'#00e5a0', fontWeight:'bold', fontSize:'1rem', cursor:'pointer' },
  btnRed:   { padding:'0.6rem 1.2rem', background:'#ff4444', border:'none', borderRadius:'8px', color:'#fff', fontWeight:'bold', cursor:'pointer' },
  btnGreen: { padding:'0.6rem 1.2rem', background:'#00e5a0', border:'none', borderRadius:'8px', color:'#0a0a0f', fontWeight:'bold', cursor:'pointer' },
  btnInstall:{ padding:'0.6rem 1.4rem', background:'linear-gradient(135deg,#7c3aed,#a855f7)', border:'none', borderRadius:'8px', color:'#fff', fontWeight:'bold', fontSize:'0.85rem', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.4rem' },
  label:    { display:'block', marginBottom:'0.4rem', color:'#888', fontSize:'0.85rem', letterSpacing:'0.08em', textTransform:'uppercase' },
  err:      { color:'#ff6b6b', fontSize:'0.9rem', marginTop:'0.5rem' },
  accent:   '#00e5a0',
  dim:      '#888',
};

// Payment info — updated with real details
const PAY = {
  easypaisa: { number:'0340-0012245', name:'Muhammad Hamza', color:'#00a651', bg:'#00a65115' },
  jazzcash:  { number:'0311-1009964', name:'Muhammad Hamza', color:'#ed1c24', bg:'#ed1c2415' },
};

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar() {
  const { token, isAdmin, logout } = useAuth();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const nav = useNavigate();
  const loc = useLocation();
  const adminMode = loc.pathname.startsWith('/admin');
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav style={{ background:'#0d0d15', borderBottom:'1px solid #1e1e2e', padding:'0 1.5rem', display:'flex', alignItems:'center', justifyContent:'space-between', height:'64px', position:'sticky', top:0, zIndex:100 }}>
      <Link to="/" style={{ textDecoration:'none', display:'flex', alignItems:'center', gap:'0.5rem' }}>
        <span style={{ fontSize:'1.4rem', fontWeight:'900', letterSpacing:'-0.02em' }}>
          <span style={{ color:'#00e5a0' }}>CHANCE</span>
          <span style={{ color:'#f0ede8' }}> WANCE</span>
        </span>
        <span style={{ fontSize:'0.6rem', background:'linear-gradient(135deg,#00e5a0,#00b8d9)', color:'#0a0a0f', padding:'2px 6px', borderRadius:'4px', fontWeight:'bold' }}>LUCKY DRAW</span>
      </Link>

      <div style={{ display:'flex', gap:'0.75rem', alignItems:'center' }}>
        {/* Install Button */}
        {!isInstalled && isInstallable && (
          <button onClick={install} style={S.btnInstall} title="Install App">
            <span>⬇</span> Install App
          </button>
        )}
        {isInstalled && (
          <span style={{ fontSize:'0.75rem', color:S.accent, background:'#00e5a015', padding:'4px 10px', borderRadius:'99px' }}>✓ Installed</span>
        )}

        {!adminMode && (
          <>
            <Link to="/draw"    style={{ color:'#888', textDecoration:'none', fontSize:'0.85rem' }}>Live Draw</Link>
            <Link to="/winners" style={{ color:'#888', textDecoration:'none', fontSize:'0.85rem' }}>Winners</Link>
          </>
        )}
        {token && !adminMode && (
          <>
            <Link to="/dashboard"  style={{ color:'#888', textDecoration:'none', fontSize:'0.85rem' }}>Dashboard</Link>
            <Link to="/buy-tokens" style={{ color:S.accent, textDecoration:'none', fontSize:'0.85rem', fontWeight:'bold' }}>Buy Tokens</Link>
            <button onClick={() => { logout(); nav('/'); }} style={{ ...S.btnGhost, padding:'0.35rem 0.9rem', fontSize:'0.8rem' }}>Logout</button>
          </>
        )}
        {isAdmin && adminMode && (
          <button onClick={() => { logout(); nav('/'); }} style={{ ...S.btnRed, padding:'0.35rem 0.9rem', fontSize:'0.8rem' }}>Logout</button>
        )}
        {!token && !isAdmin && !adminMode && (
          <>
            <Link to="/login"    style={{ color:'#888', textDecoration:'none', fontSize:'0.85rem' }}>Login</Link>
            <Link to="/register" style={{ ...S.btn, padding:'0.4rem 1rem', fontSize:'0.8rem', textDecoration:'none' }}>Register</Link>
          </>
        )}
        {!isAdmin && (
          <Link to="/admin" style={{ color:'#333', textDecoration:'none', fontSize:'0.7rem' }}>Admin</Link>
        )}
      </div>
    </nav>
  );
}

// ─── Install Banner (shows on home if installable) ────────────────────────────
function InstallBanner() {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(localStorage.getItem('installBannerDismissed'));

  if (!isInstallable || isInstalled || dismissed) return null;

  return (
    <div style={{ background:'linear-gradient(135deg,#7c3aed20,#a855f720)', border:'1px solid #7c3aed50', borderRadius:'12px', padding:'1rem 1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'1rem', marginBottom:'2rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
        <span style={{ fontSize:'2rem' }}>📱</span>
        <div>
          <div style={{ fontWeight:'700', marginBottom:'0.2rem' }}>Install Chance Wance App</div>
          <div style={{ color:'#888', fontSize:'0.85rem' }}>Add to your home screen for quick access — works offline too!</div>
        </div>
      </div>
      <div style={{ display:'flex', gap:'0.5rem' }}>
        <button onClick={install} style={{ ...S.btnInstall, fontSize:'0.9rem', padding:'0.6rem 1.5rem' }}>
          Install Now
        </button>
        <button onClick={() => { setDismissed(true); localStorage.setItem('installBannerDismissed','1'); }}
          style={{ background:'transparent', border:'1px solid #333', borderRadius:'8px', color:'#555', cursor:'pointer', padding:'0.5rem 0.8rem', fontSize:'0.8rem' }}>
          ✕
        </button>
      </div>
    </div>
  );
}

// ─── Home Page ────────────────────────────────────────────────────────────────
function HomePage() {
  const [draw, setDraw]       = useState(null);
  const [winners, setWinners] = useState([]);

  useEffect(() => {
    fetch(API + '/draws/current').then(r=>r.json()).then(d=>setDraw(d.draw)).catch(()=>{});
    fetch(API + '/winners/all').then(r=>r.json()).then(d=>setWinners((d.winners||[]).slice(0,3))).catch(()=>{});
  }, []);

  const pct = draw ? Math.round((draw.tokens_sold / draw.total_tokens) * 100) : 0;

  return (
    <div style={S.page}>
      {/* Hero */}
      <div style={{ textAlign:'center', padding:'5rem 2rem 3rem', background:'radial-gradient(ellipse at 50% 0%, #00e5a015 0%, transparent 70%)' }}>
        <div style={{ fontSize:'0.75rem', letterSpacing:'0.3em', color:S.accent, marginBottom:'1rem', textTransform:'uppercase' }}>Pakistan's #1 Lucky Draw Platform</div>
        <h1 style={{ fontSize:'clamp(2.5rem,7vw,5rem)', fontWeight:'900', lineHeight:1.05, margin:'0 0 1.5rem', letterSpacing:'-0.03em' }}>
          Buy a Token.<br/>
          <span style={{ background:'linear-gradient(135deg,#00e5a0,#00b8d9)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Change Your Luck.</span>
        </h1>
        <p style={{ color:'#888', fontSize:'1.1rem', maxWidth:'500px', margin:'0 auto 2.5rem' }}>
          Each token costs <strong style={{color:'#f0ede8'}}>Rs. 100</strong>. Only <strong style={{color:S.accent}}>400 tokens</strong> per draw. One winner takes it all.
        </p>
        <div style={{ display:'flex', gap:'1rem', justifyContent:'center', flexWrap:'wrap' }}>
          <Link to="/buy-tokens" style={{ ...S.btn, textDecoration:'none', fontSize:'1.1rem', padding:'1rem 2.5rem' }}>Buy Token — Rs. 100</Link>
          <Link to="/draw"       style={{ ...S.btnGhost, textDecoration:'none', fontSize:'1.1rem', padding:'1rem 2.5rem' }}>View Current Draw</Link>
        </div>
      </div>

      <div style={{ maxWidth:'800px', margin:'0 auto', padding:'0 1.5rem' }}>
        <InstallBanner />

        {/* Live Draw Card */}
        {draw && (
          <div style={{ ...S.card, border:'1px solid #00e5a030', background:'linear-gradient(135deg,#12121a,#0d1520)', marginBottom:'4rem' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'1rem' }}>
              <div>
                <div style={{ fontSize:'0.7rem', color:S.accent, letterSpacing:'0.15em', marginBottom:'0.4rem' }}>🔴 LIVE DRAW</div>
                <h2 style={{ fontSize:'1.6rem', fontWeight:'800', margin:'0 0 0.25rem' }}>{draw.prize_name}</h2>
                <p style={{ color:'#888', margin:0, fontSize:'0.9rem' }}>{draw.prize_specs}</p>
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={{ fontSize:'2.5rem', fontWeight:'900', color:S.accent }}>{draw.tokens_remaining}</div>
                <div style={{ fontSize:'0.75rem', color:'#888' }}>tokens left</div>
              </div>
            </div>
            <div style={{ marginTop:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.8rem', color:'#888', marginBottom:'0.5rem' }}>
                <span>{draw.tokens_sold} sold</span><span>{pct}% full</span>
              </div>
              <div style={{ background:'#1a1a26', borderRadius:'99px', height:'8px' }}>
                <div style={{ width:pct+'%', background:'linear-gradient(90deg,#00e5a0,#00b8d9)', borderRadius:'99px', height:'8px', transition:'width 0.5s' }} />
              </div>
            </div>
            <Link to="/buy-tokens" style={{ ...S.btn, display:'block', textAlign:'center', textDecoration:'none', marginTop:'1.5rem' }}>Enter the Draw</Link>
          </div>
        )}

        {/* How it works */}
        <h2 style={{ textAlign:'center', fontSize:'2rem', fontWeight:'800', marginBottom:'2.5rem' }}>How It Works</h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:'1.5rem', marginBottom:'4rem' }}>
          {[
            { n:'01', title:'Register', desc:'Create your free account in 30 seconds' },
            { n:'02', title:'Buy Token', desc:'Pay Rs. 100 via EasyPaisa or JazzCash' },
            { n:'03', title:'Upload Proof', desc:'Send your payment screenshot' },
            { n:'04', title:'Win Prize', desc:'Draw held when all 40 tokens sell out' },
          ].map(s => (
            <div key={s.n} style={{ ...S.card, textAlign:'center' }}>
              <div style={{ fontSize:'2.5rem', fontWeight:'900', color:'#1e1e2e', marginBottom:'0.75rem' }}>{s.n}</div>
              <div style={{ fontWeight:'700', marginBottom:'0.5rem', color:S.accent }}>{s.title}</div>
              <div style={{ color:'#888', fontSize:'0.9rem' }}>{s.desc}</div>
            </div>
          ))}
        </div>

        {/* Payment Methods */}
        <h2 style={{ textAlign:'center', fontSize:'2rem', fontWeight:'800', marginBottom:'2rem' }}>Payment Methods</h2>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'4rem' }}>
          {Object.entries(PAY).map(([key, info]) => (
            <div key={key} style={{ ...S.card, background:info.bg, border:'1px solid '+info.color+'40', textAlign:'center' }}>
              <div style={{ fontSize:'1rem', fontWeight:'900', color:info.color, marginBottom:'0.5rem', textTransform:'uppercase', letterSpacing:'0.1em' }}>{key}</div>
              <div style={{ fontSize:'1.4rem', fontWeight:'700', letterSpacing:'0.05em', marginBottom:'0.25rem' }}>{info.number}</div>
              <div style={{ color:'#888', fontSize:'0.85rem' }}>{info.name}</div>
            </div>
          ))}
        </div>

        {/* Recent Winners */}
        {winners.length > 0 && (
          <>
            <h2 style={{ textAlign:'center', fontSize:'2rem', fontWeight:'800', marginBottom:'2rem' }}>Recent Winners</h2>
            {winners.map((w,i) => (
              <div key={i} style={{ ...S.card, display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem' }}>
                <div>
                  <div style={{ fontWeight:'700' }}>{w.full_name}</div>
                  <div style={{ color:'#888', fontSize:'0.85rem' }}>{w.city} · Token {w.token_number}</div>
                </div>
                <div style={{ color:S.accent, fontWeight:'700', fontSize:'0.9rem' }}>{w.prize_name}</div>
              </div>
            ))}
            <div style={{ textAlign:'center', marginBottom:'4rem' }}>
              <Link to="/winners" style={{ color:S.accent, textDecoration:'none', fontSize:'0.9rem' }}>View all winners →</Link>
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
  const [form, setForm]     = useState({ username:'', email:'', password:'', phone:'', full_name:'', city:'' });
  const [err, setErr]       = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try {
      const res  = await fetch(API+'/auth/register', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (data.errors&&data.errors[0]?.msg) || 'Registration failed');
      await loginUser(form.username, form.password);
      nav('/dashboard');
    } catch(e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  const f = (k) => ({ value:form[k], onChange:e=>setForm({...form,[k]:e.target.value}) });

  return (
    <div style={{ ...S.page, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ ...S.card, width:'100%', maxWidth:'480px' }}>
        <h2 style={{ fontSize:'1.8rem', fontWeight:'800', marginBottom:'0.5rem' }}>Create Account</h2>
        <p style={{ color:'#888', marginBottom:'2rem', fontSize:'0.9rem' }}>Join Chance Wance and start winning</p>
        <form onSubmit={handle}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'1rem' }}>
            <div><label style={S.label}>Full Name</label><input style={S.input} placeholder="Ali Hassan" required {...f('full_name')} /></div>
            <div><label style={S.label}>Username</label><input style={S.input} placeholder="alihassan" required {...f('username')} /></div>
          </div>
          <div style={{ marginBottom:'1rem' }}>
            <label style={S.label}>Email</label>
            <input style={S.input} type="email" placeholder="ali@email.com" required {...f('email')} />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'1rem' }}>
            <div><label style={S.label}>Phone</label><input style={S.input} placeholder="03001234567" required {...f('phone')} /></div>
            <div><label style={S.label}>City</label><input style={S.input} placeholder="Lahore" {...f('city')} /></div>
          </div>
          <div style={{ marginBottom:'1.5rem' }}>
            <label style={S.label}>Password</label>
            <input style={S.input} type="password" placeholder="Min 6 characters" required {...f('password')} />
          </div>
          {err && <p style={S.err}>{err}</p>}
          <button style={{ ...S.btn, width:'100%', opacity:loading?0.7:1 }} disabled={loading}>
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>
        <p style={{ textAlign:'center', marginTop:'1.5rem', color:'#888', fontSize:'0.9rem' }}>
          Already have an account? <Link to="/login" style={{ color:S.accent }}>Login</Link>
        </p>
      </div>
    </div>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────
function LoginPage() {
  const { loginUser } = useAuth();
  const nav = useNavigate();
  const [form, setForm]     = useState({ username:'', password:'' });
  const [err, setErr]       = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try { await loginUser(form.username, form.password); nav('/dashboard'); }
    catch(e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ ...S.page, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ ...S.card, width:'100%', maxWidth:'400px' }}>
        <h2 style={{ fontSize:'1.8rem', fontWeight:'800', marginBottom:'0.5rem' }}>Welcome Back</h2>
        <p style={{ color:'#888', marginBottom:'2rem', fontSize:'0.9rem' }}>Login to your account</p>
        <form onSubmit={handle}>
          <div style={{ marginBottom:'1rem' }}>
            <label style={S.label}>Username</label>
            <input style={S.input} placeholder="your username" required value={form.username} onChange={e=>setForm({...form,username:e.target.value})} />
          </div>
          <div style={{ marginBottom:'1.5rem' }}>
            <label style={S.label}>Password</label>
            <input style={S.input} type="password" placeholder="••••••••" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
          </div>
          {err && <p style={S.err}>{err}</p>}
          <button style={{ ...S.btn, width:'100%', opacity:loading?0.7:1 }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p style={{ textAlign:'center', marginTop:'1.5rem', color:'#888', fontSize:'0.9rem' }}>
          New here? <Link to="/register" style={{ color:S.accent }}>Create account</Link>
        </p>
      </div>
    </div>
  );
}

// ─── Buy Tokens ───────────────────────────────────────────────────────────────
function BuyTokensPage() {
  const { token } = useAuth();
  const [qty, setQty]       = useState(1);
  const [method, setMethod] = useState('easypaisa');
  const [txId, setTxId]     = useState('');
  const [sender, setSender] = useState('');
  const [file, setFile]     = useState(null);
  const [err, setErr]       = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied]   = useState('');

  const copy = (text, key) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key); setTimeout(()=>setCopied(''), 2000);
    });
  };

  if (!token) return (
    <div style={{ ...S.page, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ textAlign:'center' }}>
        <p style={{ color:'#888', marginBottom:'1.5rem' }}>Please login to buy tokens</p>
        <Link to="/login" style={{ ...S.btn, textDecoration:'none' }}>Login</Link>
      </div>
    </div>
  );

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setSuccess(''); setLoading(true);
    try {
      const fd = new FormData();
      fd.append('token_quantity', qty);
      fd.append('payment_method', method);
      fd.append('transaction_id', txId);
      fd.append('sender_number', sender);
      if (file) fd.append('screenshot', file);
      const res  = await fetch(API+'/payments/submit', { method:'POST', headers:{ Authorization:'Bearer '+token }, body:fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setSuccess('Payment submitted successfully! Admin will review within a few hours. Your tokens will be assigned after approval.');
      setTxId(''); setSender(''); setFile(null);
    } catch(e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  const info = PAY[method];

  return (
    <div style={{ ...S.page, padding:'2rem' }}>
      <div style={{ maxWidth:'600px', margin:'0 auto' }}>
        <h1 style={{ fontSize:'2rem', fontWeight:'800', marginBottom:'0.5rem' }}>Buy Tokens</h1>
        <p style={{ color:'#888', marginBottom:'2rem' }}>Each token = Rs. 100 &nbsp;·&nbsp; Max 3 tokens per user</p>

        {/* Token counter */}
        <div style={{ ...S.card, marginBottom:'1.5rem', textAlign:'center' }}>
          <div style={{ fontSize:'0.75rem', color:'#888', marginBottom:'1rem', letterSpacing:'0.1em' }}>SELECT QUANTITY</div>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'2rem' }}>
            <button onClick={()=>setQty(Math.max(1,qty-1))} style={{ ...S.btnGhost, padding:'0.5rem 1.2rem', fontSize:'1.3rem' }}>−</button>
            <span style={{ fontSize:'3.5rem', fontWeight:'900', color:S.accent }}>{qty}</span>
            <button onClick={()=>setQty(Math.min(3,qty+1))} style={{ ...S.btn, padding:'0.5rem 1.2rem', fontSize:'1.3rem' }}>+</button>
          </div>
          <div style={{ marginTop:'1rem', fontSize:'1.3rem', fontWeight:'700' }}>
            Total: <span style={{ color:S.accent }}>Rs. {qty * 100}</span>
          </div>
        </div>

        {/* Payment method selector */}
        <div style={{ ...S.card, marginBottom:'1.5rem' }}>
          <div style={{ fontSize:'0.75rem', color:'#888', marginBottom:'1rem', letterSpacing:'0.1em' }}>PAYMENT METHOD</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'1.5rem' }}>
            {Object.entries(PAY).map(([key, info]) => (
              <button key={key} onClick={()=>setMethod(key)} style={{
                padding:'1rem', border: method===key ? '2px solid '+info.color : '1px solid #2a2a3a',
                borderRadius:'10px', background: method===key ? info.bg : '#1a1a26',
                color: method===key ? info.color : '#888', fontWeight:'800', cursor:'pointer',
                textTransform:'uppercase', fontSize:'1rem', letterSpacing:'0.05em'
              }}>
                {key === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'}
              </button>
            ))}
          </div>

          {/* Payment details card */}
          <div style={{ background:'#0a0a0f', borderRadius:'10px', padding:'1.25rem', border:'1px solid '+info.color+'30' }}>
            <div style={{ fontSize:'0.7rem', color:'#888', letterSpacing:'0.1em', marginBottom:'1rem' }}>SEND Rs. {qty*100} TO:</div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.75rem' }}>
              <div>
                <div style={{ fontSize:'0.75rem', color:'#666', marginBottom:'0.2rem' }}>Account Number</div>
                <div style={{ fontSize:'1.3rem', fontWeight:'700', color:info.color, letterSpacing:'0.08em' }}>{info.number}</div>
              </div>
              <button onClick={()=>copy(info.number.replace(/-/g,''), 'num')} style={{ background:copied==='num'?info.color+'30':'#1a1a26', border:'1px solid '+info.color+'40', borderRadius:'6px', color:copied==='num'?info.color:'#888', cursor:'pointer', padding:'0.4rem 0.8rem', fontSize:'0.75rem' }}>
                {copied==='num' ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div>
                <div style={{ fontSize:'0.75rem', color:'#666', marginBottom:'0.2rem' }}>Account Name</div>
                <div style={{ fontSize:'1rem', fontWeight:'700', color:'#f0ede8' }}>{info.name}</div>
              </div>
              <button onClick={()=>copy(info.name, 'name')} style={{ background:copied==='name'?info.color+'30':'#1a1a26', border:'1px solid '+info.color+'40', borderRadius:'6px', color:copied==='name'?info.color:'#888', cursor:'pointer', padding:'0.4rem 0.8rem', fontSize:'0.75rem' }}>
                {copied==='name' ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div style={{ marginTop:'1rem', padding:'0.75rem', background:info.color+'10', borderRadius:'8px', fontSize:'0.8rem', color:info.color }}>
              ⚠ Send exactly <strong>Rs. {qty*100}</strong> and save the transaction ID
            </div>
          </div>
        </div>

        {/* Submit form */}
        <div style={S.card}>
          <div style={{ fontSize:'0.75rem', color:'#888', marginBottom:'1rem', letterSpacing:'0.1em' }}>CONFIRM YOUR PAYMENT</div>
          <form onSubmit={handle}>
            <div style={{ marginBottom:'1rem' }}>
              <label style={S.label}>Transaction ID / Reference No.</label>
              <input style={S.input} placeholder="e.g. EP123456789 or TID-XXXXXX" required value={txId} onChange={e=>setTxId(e.target.value)} />
            </div>
            <div style={{ marginBottom:'1rem' }}>
              <label style={S.label}>Your Sender Number</label>
              <input style={S.input} placeholder="03001234567" required value={sender} onChange={e=>setSender(e.target.value)} />
            </div>
            <div style={{ marginBottom:'1.5rem' }}>
              <label style={S.label}>Payment Screenshot (Optional but recommended)</label>
              <input type="file" accept="image/*" onChange={e=>setFile(e.target.files[0])} style={{ ...S.input, padding:'0.6rem', cursor:'pointer' }} />
              {file && <div style={{ marginTop:'0.4rem', color:S.accent, fontSize:'0.8rem' }}>✓ {file.name}</div>}
            </div>
            {err     && <p style={S.err}>{err}</p>}
            {success && <div style={{ background:'#00e5a015', border:'1px solid #00e5a040', borderRadius:'8px', padding:'1rem', color:S.accent, fontSize:'0.9rem', marginBottom:'1rem' }}>{success}</div>}
            <button style={{ ...S.btn, width:'100%', opacity:loading?0.7:1 }} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Payment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── User Dashboard ────────────────────────────────────────────────────────────
function DashboardPage() {
  const { token } = useAuth();
  const nav = useNavigate();
  const [stats, setStats]       = useState(null);
  const [tokens, setTokens]     = useState([]);
  const [payments, setPayments] = useState([]);
  const [tab, setTab]           = useState('tokens');

  useEffect(() => {
    if (!token) { nav('/login'); return; }
    authFetch('/users/dashboard/stats', token).then(r=>r.json()).then(d=>setStats(d.stats));
    authFetch('/tokens/my-tokens', token).then(r=>r.json()).then(d=>setTokens(d.tokens||[]));
    authFetch('/payments/history', token).then(r=>r.json()).then(d=>setPayments(d.payments||[]));
  }, [token]);

  const statusColor = s => ({ approved:'#00e5a0', pending:'#f59e0b', rejected:'#ff4444' }[s]||'#888');

  return (
    <div style={{ ...S.page, padding:'2rem' }}>
      <div style={{ maxWidth:'900px', margin:'0 auto' }}>
        <h1 style={{ fontSize:'2rem', fontWeight:'800', marginBottom:'2rem' }}>My Dashboard</h1>

        {stats && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:'1rem', marginBottom:'2rem' }}>
            {[
              { label:'My Tokens',   value:stats.total_tokens,    color:S.accent },
              { label:'Total Spent', value:'Rs.'+stats.total_spent, color:'#f0ede8' },
              { label:'Payments',    value:stats.total_payments,  color:'#f0ede8' },
              { label:'Pending',     value:stats.pending_payments, color:'#f59e0b' },
            ].map(st => (
              <div key={st.label} style={{ ...S.card, textAlign:'center' }}>
                <div style={{ fontSize:'2rem', fontWeight:'900', color:st.color }}>{st.value}</div>
                <div style={{ color:'#888', fontSize:'0.8rem', marginTop:'0.25rem' }}>{st.label}</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display:'flex', gap:'0', marginBottom:'1.5rem', borderBottom:'1px solid #1e1e2e' }}>
          {['tokens','payments'].map(t => (
            <button key={t} onClick={()=>setTab(t)} style={{ padding:'0.6rem 1.5rem', background:'none', border:'none', borderBottom:tab===t?'2px solid '+S.accent:'2px solid transparent', color:tab===t?S.accent:'#888', cursor:'pointer', fontWeight:tab===t?'700':'400', textTransform:'capitalize', fontSize:'0.95rem' }}>
              {t === 'tokens' ? 'My Tokens' : 'Payments'}
            </button>
          ))}
        </div>

        {tab === 'tokens' && (
          tokens.length === 0
          ? <div style={{ ...S.card, textAlign:'center', padding:'3rem', color:'#888' }}>
              No tokens yet. <Link to="/buy-tokens" style={{color:S.accent}}>Buy your first token!</Link>
            </div>
          : tokens.map(t => (
              <div key={t.id} style={{ ...S.card, display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.75rem' }}>
                <div>
                  <div style={{ fontWeight:'700', fontFamily:'monospace', fontSize:'1.1rem', color:S.accent }}>{t.token_number}</div>
                  <div style={{ color:'#888', fontSize:'0.85rem' }}>{t.prize_name} · {t.title}</div>
                </div>
                {t.is_winner
                  ? <span style={{ background:'#00e5a020', color:S.accent, padding:'4px 12px', borderRadius:'99px', fontSize:'0.8rem', fontWeight:'700' }}>WINNER 🏆</span>
                  : <span style={{ background:'#1a1a26', color:'#888', padding:'4px 12px', borderRadius:'99px', fontSize:'0.8rem' }}>In Draw</span>}
              </div>
            ))
        )}

        {tab === 'payments' && (
          payments.length === 0
          ? <div style={{ ...S.card, textAlign:'center', padding:'3rem', color:'#888' }}>No payment history</div>
          : payments.map(p => (
              <div key={p.id} style={{ ...S.card, display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.75rem', flexWrap:'wrap', gap:'0.5rem' }}>
                <div>
                  <div style={{ fontWeight:'700' }}>Rs. {p.amount} · {p.token_quantity} token{p.token_quantity>1?'s':''}</div>
                  <div style={{ color:'#888', fontSize:'0.85rem' }}>TxID: {p.transaction_id||'N/A'} · {new Date(p.created_at).toLocaleDateString()}</div>
                </div>
                <span style={{ background:statusColor(p.status)+'20', color:statusColor(p.status), padding:'4px 12px', borderRadius:'99px', fontSize:'0.8rem', fontWeight:'700', textTransform:'uppercase' }}>
                  {p.status}
                </span>
              </div>
            ))
        )}

        <div style={{ marginTop:'2rem', textAlign:'center' }}>
          <Link to="/buy-tokens" style={{ ...S.btn, textDecoration:'none' }}>Buy More Tokens</Link>
        </div>
      </div>
    </div>
  );
}

// ─── Live Draw Page ────────────────────────────────────────────────────────────
function DrawPage() {
  const [draw, setDraw]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(API+'/draws/current').then(r=>r.json()).then(d=>{ setDraw(d.draw); setLoading(false); }).catch(()=>setLoading(false));
  }, []);

  if (loading) return <div style={{ ...S.page, display:'flex', alignItems:'center', justifyContent:'center' }}><div style={{color:'#888'}}>Loading...</div></div>;
  if (!draw)   return <div style={{ ...S.page, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}><div style={{ textAlign:'center', color:'#888' }}>No active draw right now. Check back soon!</div></div>;

  const pct   = Math.round((draw.tokens_sold / draw.total_tokens) * 100);
  const slots = Array.from({length:draw.total_tokens}, (_,i) => i < draw.tokens_sold);

  return (
    <div style={{ ...S.page, padding:'2rem' }}>
      <div style={{ maxWidth:'700px', margin:'0 auto' }}>
        <div style={{ textAlign:'center', marginBottom:'3rem' }}>
          <div style={{ fontSize:'0.7rem', letterSpacing:'0.2em', color:S.accent, marginBottom:'0.75rem' }}>🔴 LIVE NOW</div>
          <h1 style={{ fontSize:'2.5rem', fontWeight:'900', marginBottom:'0.5rem' }}>{draw.title}</h1>
          <p style={{ color:'#888' }}>Prize: <strong style={{color:'#f0ede8'}}>{draw.prize_name}</strong> · {draw.prize_specs}</p>
        </div>

        <div style={{ ...S.card, marginBottom:'2rem' }}>
          <div style={{ display:'flex', justifyContent:'space-around', marginBottom:'1.5rem', flexWrap:'wrap', gap:'1rem', textAlign:'center' }}>
            {[
              { label:'Sold', value:draw.tokens_sold, color:S.accent },
              { label:'Remaining', value:draw.tokens_remaining, color:'#f59e0b' },
              { label:'Price', value:'Rs.'+draw.token_price, color:'#f0ede8' },
            ].map(s => (
              <div key={s.label}>
                <div style={{ fontSize:'2rem', fontWeight:'900', color:s.color }}>{s.value}</div>
                <div style={{ color:'#888', fontSize:'0.8rem' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(8,1fr)', gap:'6px', marginBottom:'1.5rem' }}>
            {slots.map((sold,i) => (
              <div key={i} title={'Token '+(i+1)} style={{ aspectRatio:'1', borderRadius:'6px', background:sold?'linear-gradient(135deg,#00e5a0,#00b8d9)':'#1a1a26', border:sold?'none':'1px solid #2a2a3a', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.6rem', color:sold?'#0a0a0f':'#444', fontWeight:'700' }}>
                {i+1}
              </div>
            ))}
          </div>

          <div style={{ background:'#1a1a26', borderRadius:'99px', height:'10px' }}>
            <div style={{ width:pct+'%', background:'linear-gradient(90deg,#00e5a0,#00b8d9)', borderRadius:'99px', height:'10px', transition:'width 0.5s' }} />
          </div>
          <div style={{ textAlign:'center', marginTop:'0.5rem', color:'#888', fontSize:'0.85rem' }}>{pct}% full</div>
        </div>

        <div style={{ textAlign:'center' }}>
          <Link to="/buy-tokens" style={{ ...S.btn, textDecoration:'none', fontSize:'1.1rem', padding:'1rem 3rem' }}>
            {draw.is_sold_out ? 'Draw Closed' : 'Join the Draw — Rs.'+draw.token_price}
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Winners Page ──────────────────────────────────────────────────────────────
function WinnersPage() {
  const [winners, setWinners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(API+'/winners/all').then(r=>r.json()).then(d=>{ setWinners(d.winners||[]); setLoading(false); }).catch(()=>setLoading(false));
  }, []);

  return (
    <div style={{ ...S.page, padding:'2rem' }}>
      <div style={{ maxWidth:'700px', margin:'0 auto' }}>
        <div style={{ textAlign:'center', marginBottom:'3rem' }}>
          <div style={{ fontSize:'0.7rem', letterSpacing:'0.2em', color:S.accent, marginBottom:'0.75rem' }}>HALL OF FAME</div>
          <h1 style={{ fontSize:'2.5rem', fontWeight:'900' }}>Winners</h1>
        </div>
        {loading && <div style={{ textAlign:'center', color:'#888' }}>Loading...</div>}
        {!loading && winners.length === 0 && (
          <div style={{ ...S.card, textAlign:'center', padding:'4rem', color:'#888' }}>
            <div style={{ fontSize:'3rem', marginBottom:'1rem' }}>🏆</div>
            No winners announced yet. Be the first!
          </div>
        )}
        {winners.map((w,i) => (
          <div key={i} style={{ ...S.card, display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem', flexWrap:'wrap', gap:'1rem' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
              <div style={{ width:'48px', height:'48px', borderRadius:'50%', background:'linear-gradient(135deg,#00e5a0,#00b8d9)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'900', fontSize:'1.2rem', color:'#0a0a0f', flexShrink:0 }}>
                {(w.full_name||'?')[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight:'700', fontSize:'1.05rem' }}>{w.full_name}</div>
                <div style={{ color:'#888', fontSize:'0.85rem' }}>{w.city} · Token {w.token_number}</div>
              </div>
            </div>
            <div style={{ textAlign:'right' }}>
              <div style={{ color:S.accent, fontWeight:'700' }}>{w.prize_name}</div>
              <div style={{ color:'#888', fontSize:'0.8rem' }}>{w.title}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Admin Login ───────────────────────────────────────────────────────────────
function AdminLoginPage() {
  const { loginAdmin, isAdmin } = useAuth();
  const nav = useNavigate();
  const [form, setForm]     = useState({ username:'', password:'' });
  const [err, setErr]       = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (isAdmin) nav('/admin/dashboard'); }, [isAdmin]);

  const handle = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try { await loginAdmin(form.username, form.password); nav('/admin/dashboard'); }
    catch(e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ ...S.page, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem', background:'#080810' }}>
      <div style={{ ...S.card, width:'100%', maxWidth:'380px', border:'1px solid #00e5a030' }}>
        <div style={{ textAlign:'center', marginBottom:'2rem' }}>
          <div style={{ fontSize:'0.7rem', letterSpacing:'0.2em', color:S.accent, marginBottom:'0.5rem' }}>ADMIN ACCESS</div>
          <h2 style={{ fontSize:'1.6rem', fontWeight:'800' }}>Control Panel</h2>
        </div>
        <form onSubmit={handle}>
          <div style={{ marginBottom:'1rem' }}>
            <label style={S.label}>Username</label>
            <input style={S.input} placeholder="admin" required value={form.username} onChange={e=>setForm({...form,username:e.target.value})} />
          </div>
          <div style={{ marginBottom:'1.5rem' }}>
            <label style={S.label}>Password</label>
            <input style={S.input} type="password" placeholder="••••••••" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
          </div>
          {err && <p style={S.err}>{err}</p>}
          <button style={{ ...S.btn, width:'100%', opacity:loading?0.7:1 }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p style={{ textAlign:'center', marginTop:'1.5rem' }}>
          <Link to="/" style={{ color:'#888', fontSize:'0.85rem', textDecoration:'none' }}>← Back to site</Link>
        </p>
      </div>
    </div>
  );
}

// ─── Admin Dashboard ───────────────────────────────────────────────────────────
function AdminDashboard() {
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const [stats, setStats]       = useState(null);
  const [payments, setPayments] = useState([]);
  const [msg, setMsg]           = useState('');
  const adminToken = localStorage.getItem('adminToken');

  useEffect(() => {
    if (!isAdmin) { nav('/admin'); return; }
    authFetch('/admin/dashboard/stats', adminToken).then(r=>r.json()).then(d=>setStats(d.stats));
    authFetch('/admin/payments/requests', adminToken).then(r=>r.json()).then(d=>setPayments(d.payments||[]));
  }, [isAdmin]);

  const approve = async (id) => {
    const res = await authFetch('/admin/payments/'+id+'/approve', adminToken, { method:'POST' });
    if (res.ok) {
      setMsg('Payment #'+id+' approved!');
      setPayments(payments.filter(p=>p.id!==id));
      setTimeout(()=>setMsg(''), 3000);
    }
  };

  return (
    <div style={{ ...S.page, padding:'2rem' }}>
      <div style={{ maxWidth:'1000px', margin:'0 auto' }}>
        <h1 style={{ fontSize:'2rem', fontWeight:'800', marginBottom:'2rem' }}>Admin Dashboard</h1>

        {msg && <div style={{ background:'#00e5a015', border:'1px solid #00e5a040', borderRadius:'8px', padding:'1rem', color:S.accent, marginBottom:'1.5rem', fontSize:'0.9rem' }}>{msg}</div>}

        {stats && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:'1rem', marginBottom:'2rem' }}>
            {[
              { label:'Total Users',  value:stats.total_users,      color:S.accent },
              { label:'Total Tokens', value:stats.total_tokens,     color:'#f0ede8' },
              { label:'Revenue',      value:'Rs.'+stats.total_revenue, color:'#00b8d9' },
              { label:'Pending',      value:stats.pending_payments, color:'#f59e0b' },
            ].map(st => (
              <div key={st.label} style={{ ...S.card, textAlign:'center' }}>
                <div style={{ fontSize:'2rem', fontWeight:'900', color:st.color }}>{st.value}</div>
                <div style={{ color:'#888', fontSize:'0.8rem', marginTop:'0.25rem' }}>{st.label}</div>
              </div>
            ))}
          </div>
        )}

        <h2 style={{ fontSize:'1.3rem', fontWeight:'700', marginBottom:'1rem' }}>
          Pending Approvals
          {payments.length > 0 && <span style={{ marginLeft:'0.5rem', background:'#f59e0b20', color:'#f59e0b', padding:'2px 8px', borderRadius:'99px', fontSize:'0.8rem' }}>{payments.length}</span>}
        </h2>

        {payments.length === 0
          ? <div style={{ ...S.card, textAlign:'center', padding:'3rem', color:'#888' }}>No pending payments 🎉</div>
          : payments.map(p => (
              <div key={p.id} style={{ ...S.card, marginBottom:'0.75rem' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'1rem' }}>
                  <div>
                    <div style={{ fontWeight:'700', marginBottom:'0.25rem' }}>{p.full_name} <span style={{ color:'#888', fontWeight:'400', fontSize:'0.85rem' }}>({p.phone})</span></div>
                    <div style={{ color:'#888', fontSize:'0.85rem', marginBottom:'0.2rem' }}>Rs. {p.amount} · {p.token_quantity} token{p.token_quantity>1?'s':''} · {p.city}</div>
                    <div style={{ color:'#666', fontSize:'0.8rem' }}>TxID: {p.transaction_id||'N/A'} · Sender: {p.sender_number||'N/A'}</div>
                    <div style={{ color:'#444', fontSize:'0.75rem', marginTop:'0.25rem' }}>{new Date(p.created_at).toLocaleString()}</div>
                  </div>
                  <div style={{ display:'flex', gap:'0.5rem', alignItems:'center' }}>
                    {p.screenshot_url && (
                      <a href={'http://localhost:5000'+p.screenshot_url} target="_blank" rel="noreferrer" style={{ ...S.btnGhost, padding:'0.4rem 1rem', fontSize:'0.8rem', textDecoration:'none' }}>View</a>
                    )}
                    <button onClick={()=>approve(p.id)} style={{ ...S.btnGreen, fontSize:'0.85rem' }}>✓ Approve</button>
                  </div>
                </div>
              </div>
            ))
        }
      </div>
    </div>
  );
}

// ─── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div style={S.page}>
          <Navbar />
          <Routes>
            <Route path="/"                element={<HomePage />} />
            <Route path="/register"        element={<RegisterPage />} />
            <Route path="/login"           element={<LoginPage />} />
            <Route path="/buy-tokens"      element={<BuyTokensPage />} />
            <Route path="/dashboard"       element={<DashboardPage />} />
            <Route path="/draw"            element={<DrawPage />} />
            <Route path="/winners"         element={<WinnersPage />} />
            <Route path="/admin"           element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="*"               element={<Navigate to="/" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}
