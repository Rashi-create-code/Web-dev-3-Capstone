import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field } from '../components/ui';
import { validateLogin, validateRegister } from '../utils/validate';

const home = (role) => (role === 'customer' ? '/' : '/dashboard');

export function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={home(user.role)} replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateLogin(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`);
      navigate(location.state?.from || home(u.role), { replace: true });
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const demo = (email) => setForm({ email, password: 'Password@123' });

  return (
    <div className="container auth">
      <form className="card" onSubmit={submit} noValidate>
        <h1>Log in</h1>
        <Field label="Email" error={errors.email}><input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password" error={errors.password}><input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" /></Field>
        <button className="btn block" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        <p className="muted center">New here? <Link to="/register">Create an account</Link></p>
        <div className="demo">
          <small className="muted">Demo accounts (password Password@123)</small>
          <div className="chips">
            <button type="button" className="chip" onClick={() => demo('customer1@shop.test')}>Customer</button>
            <button type="button" className="chip" onClick={() => demo('seller1@shop.test')}>Seller</button>
            <button type="button" className="chip" onClick={() => demo('admin@shop.test')}>Admin</button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'customer' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={home(user.role)} replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateRegister(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const u = await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, role: form.role });
      toast.success('Account created');
      navigate(home(u.role), { replace: true });
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="container auth">
      <form className="card" onSubmit={submit} noValidate>
        <h1>Create your account</h1>
        <Field label="Full name" error={errors.name}><input value={form.name} onChange={set('name')} autoComplete="name" /></Field>
        <Field label="Email" error={errors.email}><input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password" error={errors.password}><input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
        <Field label="Confirm password" error={errors.confirm}><input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
        <Field label="I want to">
          <select value={form.role} onChange={set('role')}>
            <option value="customer">Shop as a customer</option>
            <option value="seller">Sell products as a seller</option>
          </select>
        </Field>
        <button className="btn block" disabled={busy}>{busy ? 'Creating...' : 'Sign up'}</button>
        <p className="muted center">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
