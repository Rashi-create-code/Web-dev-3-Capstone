import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Empty, Loader, Pagination, StatusBadge } from '../components/ui';
import { dateText, money } from '../utils/format';

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function Orders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setOrders(null);
    api.orders({ status, page, limit: 8 })
      .then((r) => { setOrders(r.data.orders); setMeta(r.meta); })
      .catch((e) => setError(e.message));
  }, [status, page]);

  return (
    <div className="container narrow">
      <h1>My orders</h1>
      <div className="chips">
        {STATUSES.map((s) => (
          <button key={s || 'all'} className={status === s ? 'chip on' : 'chip'} onClick={() => { setStatus(s); setPage(1); }}>
            {s ? s[0] + s.slice(1).toLowerCase() : 'All'}
          </button>
        ))}
      </div>
      {error ? <Empty title="Could not load orders">{error}</Empty> : !orders ? <Loader /> : orders.length === 0 ? (
        <Empty title="No orders here yet"><Link to="/" className="btn">Browse products</Link></Empty>
      ) : (
        <div className="stack">
          {orders.map((o) => (
            <Link to={`/orders/${o._id}`} className="card order-row" key={o._id}>
              <div className="grow">
                <strong>Order #{o._id.slice(-6).toUpperCase()}</strong>
                <small className="muted">{dateText(o.createdAt)} · {o.items.length} item{o.items.length === 1 ? '' : 's'} · sold by {o.seller?.name}</small>
                <small>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</small>
              </div>
              <div className="right"><StatusBadge status={o.status} /><strong>{money(o.totalCents)}</strong></div>
            </Link>
          ))}
        </div>
      )}
      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}
