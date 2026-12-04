import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import { Empty, Field } from '../components/ui';
import { validateDelivery } from '../utils/validate';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, refreshCart } = useShop();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user.name, phone: '', line1: user.address?.line1 || '', city: user.address?.city || '',
    state: user.address?.state || '', pincode: user.address?.pincode || ''
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (cart.items.length === 0) {
    return <div className="container"><Empty title="Nothing to check out"><Link to="/" className="btn">Browse products</Link></Empty></div>;
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateDelivery(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const r = await api.checkout(form);
      await refreshCart();
      toast.success(r.data.orders.length > 1 ? `${r.data.orders.length} orders placed (one per seller)` : 'Order placed');
      navigate('/orders');
    } catch (err) {
      toast.error(err.message);
      refreshCart();
    } finally { setBusy(false); }
  };

  return (
    <div className="container checkout">
      <form className="card" onSubmit={submit} noValidate>
        <h1>Delivery details</h1>
        <div className="form-grid">
          <Field label="Receiver name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Phone" error={errors.phone}><input value={form.phone} onChange={set('phone')} inputMode="tel" /></Field>
          <Field label="Street address" error={errors.line1}><input value={form.line1} onChange={set('line1')} /></Field>
          <Field label="City" error={errors.city}><input value={form.city} onChange={set('city')} /></Field>
          <Field label="State" error={errors.state}><input value={form.state} onChange={set('state')} /></Field>
          <Field label="Pincode" error={errors.pincode}><input value={form.pincode} onChange={set('pincode')} /></Field>
        </div>
        <button className="btn" disabled={busy}>{busy ? 'Placing order...' : `Place order · $${cart.total}`}</button>
      </form>
      <aside className="card">
        <h3>Order summary</h3>
        {cart.items.map((i) => (
          <div className="row between sum-line" key={i.product._id}><span>{i.quantity} × {i.product.name}</span><span>${i.lineTotal}</span></div>
        ))}
        <hr />
        <div className="row between"><strong>Total</strong><strong>${cart.total}</strong></div>
        <p className="muted">Items from different sellers are split into separate orders automatically.</p>
      </aside>
    </div>
  );
}
