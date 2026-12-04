import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Empty, Loader, StatusBadge } from '../components/ui';
import { dateTime, money } from '../utils/format';

const NEXT = { PENDING: 'CONFIRMED', CONFIRMED: 'SHIPPED', SHIPPED: 'DELIVERED' };
const STEPS = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED'];

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.order(id).then((r) => setOrder(r.data.order)).catch((e) => setError(e.message));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (error) return <div className="container"><Empty title="Order not found">{error}</Empty></div>;
  if (!order) return <div className="container"><Loader /></div>;

  const act = async (fn, msg) => {
    try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(e.message); }
  };
  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);
  const next = NEXT[order.status];
  const staff = user.role === 'seller' || user.role === 'admin';
  const reached = STEPS.indexOf(order.status);

  return (
    <div className="container narrow">
      <p className="crumbs"><Link to={staff ? '/dashboard' : '/orders'}>{staff ? 'Dashboard' : 'My orders'}</Link> / #{order._id.slice(-6).toUpperCase()}</p>
      <div className="row between"><h1>Order #{order._id.slice(-6).toUpperCase()}</h1><StatusBadge status={order.status} /></div>

      {order.status !== 'CANCELLED' && (
        <ol className="tracker">
          {STEPS.map((s, i) => <li key={s} className={i <= reached ? 'done' : ''}>{s[0] + s.slice(1).toLowerCase()}</li>)}
        </ol>
      )}

      <div className="card">
        <h3>Items</h3>
        {order.items.map((i) => (
          <div className="row between sum-line" key={String(i.product?._id || i.product) + i.name}>
            <span>{i.quantity} × {i.name} <small className="muted">(${i.unitPrice} each)</small></span>
            <span>${i.lineTotal}</span>
          </div>
        ))}
        <hr />
        <div className="row between"><strong>Total</strong><strong>{money(order.totalCents)}</strong></div>
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Delivery</h3>
          <p>{order.delivery.name}<br />{order.delivery.line1}<br />{order.delivery.city}, {order.delivery.state} {order.delivery.pincode}<br />{order.delivery.phone}</p>
        </div>
        <div className="card">
          <h3>Payment</h3>
          <p>{order.payment.method === 'SIMULATED' ? 'Simulated payment' : order.payment.method}<br />Status: <strong>{order.payment.status}</strong><br /><small className="muted">Ref {order.payment.reference}</small></p>
          {staff && <p className="muted">Customer: {order.customer?.name} ({order.customer?.email})</p>}
        </div>
      </div>

      <div className="card">
        <h3>Status history</h3>
        <ul className="timeline">
          {order.statusHistory.map((h, i) => (
            <li key={i}><strong>{h.status[0] + h.status.slice(1).toLowerCase()}</strong> <small className="muted">{dateTime(h.at)}</small>{h.note && <p>{h.note}</p>}</li>
          ))}
        </ul>
      </div>

      <div className="row gap">
        {staff && next && <button className="btn" onClick={() => act(() => api.setOrderStatus(order._id, next), `Order marked ${next.toLowerCase()}`)}>Mark as {next.toLowerCase()}</button>}
        {canCancel && <button className="btn danger" onClick={() => window.confirm('Cancel this order? Stock will be restored.') && act(() => api.cancelOrder(order._id, 'Cancelled from the web app'), 'Order cancelled')}>Cancel order</button>}
      </div>
    </div>
  );
}
