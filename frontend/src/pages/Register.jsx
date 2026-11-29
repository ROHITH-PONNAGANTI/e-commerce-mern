import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters.';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) e.password = 'Password must contain a letter and a number.';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match.';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const field = (name, label, type = 'text', auto) => (
    <div className="mb-3">
      <label className="form-label" htmlFor={name}>{label}</label>
      <input id={name} type={type} autoComplete={auto} className={`form-control ${errors[name] ? 'is-invalid' : ''}`} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
    </div>
  );

  return (
    <div className="container py-5">
      <div className="card auth-card">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <span className="brand-mark mb-3" style={{ width: 52, height: 52, fontSize: '1.5rem' }}><i className="bi bi-person-plus"></i></span>
            <h1 className="h3">Create your account</h1>
            <p className="text-muted mb-0">Start shopping in a minute</p>
          </div>
          {serverError && <div className="alert alert-danger py-2" role="alert">{serverError}</div>}
          <form onSubmit={submit} noValidate>
            {field('name', 'Full name', 'text', 'name')}
            {field('email', 'Email', 'email', 'email')}
            {field('password', 'Password', 'password', 'new-password')}
            {field('confirm', 'Confirm password', 'password', 'new-password')}
            <button className="btn btn-primary w-100 btn-lg" disabled={busy}>
              {busy && <span className="spinner-border spinner-border-sm me-2"></span>}Create account
            </button>
          </form>
          <p className="text-center mt-3 mb-0">Already registered? <Link to="/login">Log in</Link></p>
        </div>
      </div>
    </div>
  );
}
