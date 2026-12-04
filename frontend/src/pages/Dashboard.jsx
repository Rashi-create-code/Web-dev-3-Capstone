import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Empty, Field, Loader, Pagination, StatusBadge } from '../components/ui';
import { dateText, money } from '../utils/format';
import { validateProduct } from '../utils/validate';

/* ---------- Overview: reports & analytics ---------- */
function Overview() {
  const [sales, setSales] = useState(null);
  const [best, setBest] = useState([]);
  const [inv, setInv] = useState([]);
  const [low, setLow] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.salesSummary({ groupBy: 'day' }), api.bestSelling({ limit: 5 }), api.inventorySummary(), api.lowStock()])
      .then(([s, b, i, l]) => {
        setSales(s.data.summary); setBest(b.data.bestSelling); setInv(i.data.inventorySummary); setLow(l.data.products);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <Empty title="Could not load reports">{error}</Empty>;
  if (!sales) return <Loader />;

  const revenue = sales.reduce((n, s) => n + s.revenueCents, 0);
  const orders = sales.reduce((n, s) => n + s.orders, 0);
  const units = sales.reduce((n, s) => n + s.unitsSold, 0);
  const max = Math.max(1, ...sales.map((s) => s.revenueCents));

  return (
    <div className="stack">
      <div className="stats">
        <div className="card stat"><span>Revenue</span><strong>{money(revenue)}</strong></div>
        <div className="card stat"><span>Orders</span><strong>{orders}</strong></div>
        <div className="card stat"><span>Units sold</span><strong>{units}</strong></div>
        <div className="card stat"><span>Low stock items</span><strong>{low.length}</strong></div>
      </div>

      <div className="card">
        <h3>Revenue by day</h3>
        {sales.length === 0 ? <p className="muted">No confirmed sales yet.</p> : (
          <div className="bars">
            {sales.map((s) => (
              <div className="bar" key={s.date} title={`${s.date}: ${money(s.revenueCents)}`}>
                <div style={{ height: `${Math.max(4, (s.revenueCents / max) * 100)}%` }} />
                <small>{s.date.slice(5)}</small>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Best sellers</h3>
          {best.length === 0 ? <p className="muted">No sales yet.</p> : (
            <table className="table"><tbody>
              {best.map((b) => (
                <tr key={b.productId}><td>{b.name}</td><td className="num">{b.totalQuantitySold} sold</td><td className="num">{money(b.totalRevenueCents)}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
        <div className="card">
          <h3>Low stock</h3>
          {low.length === 0 ? <p className="muted">All products are well stocked.</p> : (
            <table className="table"><tbody>
              {low.map((p) => (
                <tr key={p._id}><td>{p.name}</td><td className="num danger">{p.stock} left</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Inventory by category</h3>
        <div className="scroll">
          <table className="table">
            <thead><tr><th>Category</th><th className="num">Products</th><th className="num">Units</th><th className="num">Stock value</th><th className="num">Low stock</th></tr></thead>
            <tbody>
              {inv.map((c) => (
                <tr key={c.categoryId}><td>{c.categoryName}</td><td className="num">{c.productCount}</td><td className="num">{c.totalUnits}</td><td className="num">{money(c.stockValueCents)}</td><td className="num">{c.lowStockCount}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------- Products: full CRUD + stock ---------- */
const emptyProduct = { name: '', description: '', price: '', category: '', stock: '', lowStockThreshold: 5, imageUrl: '', isActive: true };

function ProductForm({ initial, categories, onSaved, onCancel }) {
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const editing = !!initial._id;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateProduct(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = {
      name: form.name.trim(), description: form.description.trim(), priceCents: Math.round(Number(form.price) * 100),
      category: form.category, stock: Number(form.stock), lowStockThreshold: Number(form.lowStockThreshold) || 0,
      imageUrl: form.imageUrl.trim()
    };
    if (editing) body.isActive = form.isActive;
    setBusy(true);
    try {
      if (editing) await api.updateProduct(initial._id, body); else await api.createProduct(body);
      toast.success(editing ? 'Product updated' : 'Product created');
      onSaved();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h3>{editing ? 'Edit product' : 'Add a product'}</h3>
      <div className="form-grid">
        <Field label="Name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
        <Field label="Category" error={errors.category}>
          <select value={form.category} onChange={set('category')}>
            <option value="">Choose...</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Price ($)" error={errors.price}><input type="number" step="0.01" min="0" value={form.price} onChange={set('price')} /></Field>
        <Field label="Stock" error={errors.stock}><input type="number" min="0" value={form.stock} onChange={set('stock')} /></Field>
        <Field label="Low stock alert at"><input type="number" min="0" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} /></Field>
        <Field label="Image link (optional)" error={errors.imageUrl}><input value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." /></Field>
      </div>
      <Field label="Description" error={errors.description}><textarea rows="3" value={form.description} onChange={set('description')} /></Field>
      {editing && (
        <label className="check"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Visible in the shop</label>
      )}
      <div className="row gap">
        <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function Products({ role }) {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    const fetcher = role === 'seller' ? api.myProducts : api.products;
    fetcher({ page, limit: 10 }).then((r) => { setItems(r.data.products); setMeta(r.meta); }).catch((e) => toast.error(e.message));
  }, [role, page]); // eslint-disable-line
  useEffect(load, [load]);
  useEffect(() => { api.categories().then((r) => setCategories(r.data.categories)); }, []);

  const edit = (p) => setEditing({ ...emptyProduct, ...p, price: (p.priceCents / 100).toFixed(2), category: p.category?._id || p.category, imageUrl: p.imageUrl || '' });

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try { const r = await api.deleteProduct(p._id); toast.success(r.message); load(); } catch (e) { toast.error(e.message); }
  };
  const stock = async (p, body) => {
    try { await api.updateStock(p._id, body); load(); } catch (e) { toast.error(e.message); }
  };

  if (editing) return <ProductForm initial={editing} categories={categories} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;

  return (
    <div>
      <div className="row between"><h3>{role === 'seller' ? 'Your products' : 'All products'}</h3><button className="btn sm" onClick={() => setEditing({ ...emptyProduct })}>Add product</button></div>
      {!items ? <Loader /> : items.length === 0 ? <Empty title="No products yet">Add your first product to start selling.</Empty> : (
        <div className="card scroll">
          <table className="table">
            <thead><tr><th>Product</th><th className="num">Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p._id}>
                  <td><Link to={`/product/${p._id}`}>{p.name}</Link><br /><small className="muted">{p.category?.name}</small></td>
                  <td className="num">${p.price}</td>
                  <td>
                    <div className="stepper sm">
                      <button aria-label="Decrease stock" disabled={p.stock < 1} onClick={() => stock(p, { delta: -1 })}>−</button>
                      <span className={p.stock <= p.lowStockThreshold ? 'danger' : ''}>{p.stock}</span>
                      <button aria-label="Increase stock" onClick={() => stock(p, { delta: 1 })}>+</button>
                    </div>
                  </td>
                  <td>{p.isActive ? <span className="badge delivered">Active</span> : <span className="badge cancelled">Hidden</span>}</td>
                  <td className="actions"><button className="btn ghost sm" onClick={() => edit(p)}>Edit</button><button className="btn ghost sm danger" onClick={() => remove(p)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}

/* ---------- Orders management ---------- */
const NEXT = { PENDING: 'CONFIRMED', CONFIRMED: 'SHIPPED', SHIPPED: 'DELIVERED' };

function OrdersPanel() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState(null);
  const [meta, setMeta] = useState(null);

  const load = useCallback(() => {
    api.orders({ status, page, limit: 10 }).then((r) => { setOrders(r.data.orders); setMeta(r.meta); }).catch((e) => toast.error(e.message));
  }, [status, page]); // eslint-disable-line
  useEffect(load, [load]);

  const act = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(e.message); } };

  return (
    <div>
      <div className="chips">
        {['', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
          <button key={s || 'all'} className={status === s ? 'chip on' : 'chip'} onClick={() => { setStatus(s); setPage(1); }}>{s ? s[0] + s.slice(1).toLowerCase() : 'All'}</button>
        ))}
      </div>
      {!orders ? <Loader /> : orders.length === 0 ? <Empty title="No orders found" /> : (
        <div className="card scroll">
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th className="num">Total</th><th>Status</th><th /></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td><Link to={`/orders/${o._id}`}>#{o._id.slice(-6).toUpperCase()}</Link></td>
                  <td>{o.customer?.name}</td>
                  <td>{dateText(o.createdAt)}</td>
                  <td className="num">{money(o.totalCents)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="actions">
                    {NEXT[o.status] && <button className="btn sm" onClick={() => act(() => api.setOrderStatus(o._id, NEXT[o.status]), `Marked ${NEXT[o.status].toLowerCase()}`)}>{NEXT[o.status][0] + NEXT[o.status].slice(1).toLowerCase()}</button>}
                    {['PENDING', 'CONFIRMED'].includes(o.status) && <button className="btn ghost sm danger" onClick={() => window.confirm('Cancel this order?') && act(() => api.cancelOrder(o._id, 'Cancelled by staff'), 'Order cancelled')}>Cancel</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}

/* ---------- Admin: users ---------- */
function UsersPanel() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState(null);
  const [meta, setMeta] = useState(null);

  const load = useCallback(() => {
    api.users({ role, page, limit: 10 }).then((r) => { setUsers(r.data.users); setMeta(r.meta); }).catch((e) => toast.error(e.message));
  }, [role, page]); // eslint-disable-line
  useEffect(load, [load]);

  const act = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(e.message); } };

  return (
    <div>
      <div className="chips">
        {['', 'customer', 'seller', 'admin'].map((r) => (
          <button key={r || 'all'} className={role === r ? 'chip on' : 'chip'} onClick={() => { setRole(r); setPage(1); }}>{r ? r[0].toUpperCase() + r.slice(1) + 's' : 'Everyone'}</button>
        ))}
      </div>
      {!users ? <Loader /> : (
        <div className="card scroll">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{dateText(u.createdAt)}</td>
                  <td>{u.isActive ? <span className="badge delivered">Active</span> : <span className="badge cancelled">Deactivated</span>}</td>
                  <td className="actions">
                    {u._id !== me._id && (
                      <>
                        <button className="btn ghost sm" onClick={() => act(() => api.setUserActive(u._id, !u.isActive), u.isActive ? 'User deactivated' : 'User activated')}>{u.isActive ? 'Deactivate' : 'Activate'}</button>
                        <button className="btn ghost sm danger" onClick={() => window.confirm(`Delete ${u.name}?`) && act(() => api.deleteUser(u._id), 'User deleted')}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}

/* ---------- Admin: categories ---------- */
function CategoriesPanel() {
  const toast = useToast();
  const [cats, setCats] = useState(null);
  const [form, setForm] = useState({ id: '', name: '', description: '' });
  const [error, setError] = useState('');

  const load = () => api.categories().then((r) => setCats(r.data.categories));
  useEffect(() => { load(); }, []);

  const reset = () => { setForm({ id: '', name: '', description: '' }); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters');
    setError('');
    const slug = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      if (form.id) await api.updateCategory(form.id, { name: form.name.trim(), slug, description: form.description.trim() });
      else await api.createCategory({ name: form.name.trim(), slug, description: form.description.trim() });
      toast.success(form.id ? 'Category updated' : 'Category created');
      reset(); load();
    } catch (err) { toast.error(err.message); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try { await api.deleteCategory(c._id); toast.success('Category deleted'); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="two-col">
      <form className="card" onSubmit={submit} noValidate>
        <h3>{form.id ? 'Edit category' : 'Add a category'}</h3>
        <Field label="Name" error={error}><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Description"><textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="row gap"><button className="btn">Save category</button>{form.id && <button type="button" className="btn ghost" onClick={reset}>Cancel</button>}</div>
      </form>
      <div className="card">
        <h3>Categories</h3>
        {!cats ? <Loader /> : (
          <ul className="plain">
            {cats.map((c) => (
              <li key={c._id} className="row between">
                <span><strong>{c.name}</strong><br /><small className="muted">{c.description}</small></span>
                <span className="actions">
                  <button className="btn ghost sm" onClick={() => setForm({ id: c._id, name: c.name, description: c.description || '' })}>Edit</button>
                  <button className="btn ghost sm danger" onClick={() => remove(c)}>Delete</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------- Dashboard shell ---------- */
export default function Dashboard() {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const tabs = [
    ['overview', 'Overview'], ['products', 'Products'], ['orders', 'Orders'],
    ...(admin ? [['categories', 'Categories'], ['users', 'Users']] : [])
  ];
  const [tab, setTab] = useState('overview');

  return (
    <div className="container">
      <h1>{admin ? 'Admin panel' : 'Seller panel'}</h1>
      <div className="tabs" role="tablist">
        {tabs.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'tab on' : 'tab'} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'products' && <Products role={user.role} />}
      {tab === 'orders' && <OrdersPanel />}
      {tab === 'categories' && admin && <CategoriesPanel />}
      {tab === 'users' && admin && <UsersPanel />}
    </div>
  );
}
