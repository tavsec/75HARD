import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../api/auth.js';
import { useAuth } from '../hooks/useAuth.js';

export default function RegisterScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user, accessToken, refreshToken } = await register({ email, username, password });
      authLogin(user, accessToken, refreshToken);
      navigate('/today', { replace: true });
    } catch (err) {
      setError(err.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '12px 16px', background: '#0d0d0c',
    border: '1px solid #1a1a18', color: '#f4f1ea', fontSize: 15, outline: 'none',
  };
  const labelStyle = {
    display: 'block', fontFamily: "'JetBrains Mono', monospace", fontSize: 11,
    letterSpacing: '0.12em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 8,
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a09', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 48 }}>
          <div style={{ width: 32, height: 32, background: '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: '#0a0a09' }}>75</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, letterSpacing: '0.16em', color: '#f4f1ea' }}>HARD</div>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: '0.14em', color: '#6b6b66', textTransform: 'uppercase', marginBottom: 12 }}>Start your challenge</div>
        <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.04em', color: '#f4f1ea', marginBottom: 40 }}>Register</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label htmlFor="reg-email" style={labelStyle}>Email</label>
            <input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'} onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          <div>
            <label htmlFor="reg-username" style={labelStyle}>Username</label>
            <input id="reg-username" type="text" value={username} onChange={e => setUsername(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'} onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          <div>
            <label htmlFor="reg-password" style={labelStyle}>Password</label>
            <input id="reg-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle}
              onFocus={e => e.target.style.borderColor = '#22C55E'} onBlur={e => e.target.style.borderColor = '#1a1a18'} />
          </div>
          {error && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#d97757', letterSpacing: '0.06em' }}>{error}</div>}
          <button type="submit" disabled={loading} style={{ padding: '14px', background: '#22C55E', color: '#0a0a09', border: 'none', fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <div style={{ marginTop: 24, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#6b6b66', letterSpacing: '0.06em' }}>
          Have an account? <Link to="/login" style={{ color: '#22C55E', textDecoration: 'none' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
