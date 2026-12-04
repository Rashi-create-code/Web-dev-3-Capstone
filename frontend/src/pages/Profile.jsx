import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field } from '../components/ui';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user.name, line1: user.address?.line1 || '', city: user.address?.city || '',
    state: user.address?.state || '', pincode: user.address?.pincode || ''
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: 'Name must be at least 2 characters' });
    setErrors({});
    try {
      const { name, ...address } = form;
      const r = await api.updateMe({ name: name.trim(), address });
      setUser(r.data.user);
      toast.success('Profile updated');
    } catch (err) { toast.error(err.message); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (!pw.currentPassword) return toast.error('Enter your current password');
    if (pw.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    try {
      await api.changePassword(pw);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success('Password changed');
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="container narrow">
      <h1>My profile</h1>
      <p className="muted">{user.email} · {user.role}</p>
      <form className="card" onSubmit={saveProfile} noValidate>
        <h3>Details</h3>
        <div className="form-grid">
          <Field label="Name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Street address"><input value={form.line1} onChange={set('line1')} /></Field>
          <Field label="City"><input value={form.city} onChange={set('city')} /></Field>
          <Field label="State"><input value={form.state} onChange={set('state')} /></Field>
          <Field label="Pincode"><input value={form.pincode} onChange={set('pincode')} /></Field>
        </div>
        <button className="btn">Save changes</button>
      </form>
      <form className="card" onSubmit={savePassword} noValidate>
        <h3>Change password</h3>
        <div className="form-grid">
          <Field label="Current password"><input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password"><input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field>
        </div>
        <button className="btn">Update password</button>
      </form>
    </div>
  );
}
