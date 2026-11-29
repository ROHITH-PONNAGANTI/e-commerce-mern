import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function Login() {
  const { login, user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  if (user) return <Navigate to={from || (isAdmin ? '/admin' : '/')} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) return setError('Please enter your email and password.');
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      navigate(from || (u.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const fill = (email, password) => setForm({ email, password });

  return (
    <div className="container py-5">
      <div className="card auth-card">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <span className="brand-mark mb-3" style={{ width: 52, height: 52, fontSize: '1.5rem' }}><i className="bi bi-person-lock"></i></span>
            <h1 className="h3">Welcome back</h1>
            <p className="text-muted mb-0">Log in to your account</p>
          </div>
          {location.state?.from && <div className="alert alert-info py-2 small">Please log in to continue.</div>}
          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
          <form onSubmit={submit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="input-group">
                <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShow((s) => !s)} aria-label="Toggle password visibility"><i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`}></i></button>
              </div>
            </div>
            <button className="btn btn-primary w-100 btn-lg" disabled={busy}>
              {busy && <span className="spinner-border spinner-border-sm me-2"></span>}Log in
            </button>
          </form>
          <p className="text-center mt-3 mb-3">New here? <Link to="/register">Create an account</Link></p>
          <div className="demo-box p-3 small">
            <div className="fw-semibold mb-2"><i className="bi bi-info-circle me-1"></i>Demo accounts (after running the seed script)</div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => fill('customer@shop.com', 'Customer@123')}>Use customer</button>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => fill('admin@shop.com', 'Admin@123')}>Use admin</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
