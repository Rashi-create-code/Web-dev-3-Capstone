// Small fetch wrapper: adds the JWT, refreshes it once when expired, unwraps { success, data }.
export const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const API = `${BASE_URL}/api/v1`;

const store = {
  get access() { return localStorage.getItem('accessToken'); },
  get refresh() { return localStorage.getItem('refreshToken'); },
  set(tokens) {
    if (tokens.accessToken) localStorage.setItem('accessToken', tokens.accessToken);
    if (tokens.refreshToken) localStorage.setItem('refreshToken', tokens.refreshToken);
  },
  clear() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }
};
export const tokens = store;

let onAuthLost = () => {};
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || [];
  }
}

let refreshing = null;
const refreshTokens = async () => {
  if (!store.refresh) return false;
  if (!refreshing) {
    refreshing = fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: store.refresh })
    })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) return false;
        store.set(body.data);
        return true;
      })
      .catch(() => false)
      .finally(() => { refreshing = null; });
  }
  return refreshing;
};

const buildQuery = (params) => {
  const q = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const request = async (method, path, { body, params, auth = true } = {}, retried = false) => {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && store.access) headers.Authorization = `Bearer ${store.access}`;

  let res;
  try {
    res = await fetch(`${API}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  let payload = {};
  try { payload = await res.json(); } catch { /* empty body */ }

  if (res.status === 401 && auth && !retried && store.refresh && !path.startsWith('/auth/')) {
    if (await refreshTokens()) return request(method, path, { body, params, auth }, true);
    store.clear();
    onAuthLost();
  }

  if (!res.ok) {
    const detail = payload.errors?.length ? payload.errors.map((e) => e.message).join('. ') : '';
    throw new ApiError(detail || payload.message || 'Something went wrong', res.status, payload.errors);
  }
  return payload;
};

const get = (p, params) => request('GET', p, { params });
const post = (p, body) => request('POST', p, { body });
const patch = (p, body) => request('PATCH', p, { body });
const del = (p) => request('DELETE', p);

export const api = {
  // auth & users
  register: (b) => request('POST', '/auth/register', { body: b, auth: false }),
  login: (b) => request('POST', '/auth/login', { body: b, auth: false }),
  logout: (refreshToken) => request('POST', '/auth/logout', { body: { refreshToken }, auth: false }),
  me: () => get('/auth/me'),
  updateMe: (b) => patch('/users/me', b),
  changePassword: (b) => patch('/users/me/password', b),
  users: (params) => get('/users', params),
  setUserActive: (id, isActive) => patch(`/users/${id}/status`, { isActive }),
  deleteUser: (id) => del(`/users/${id}`),
  // catalogue
  categories: () => get('/categories'),
  createCategory: (b) => post('/categories', b),
  updateCategory: (id, b) => patch(`/categories/${id}`, b),
  deleteCategory: (id) => del(`/categories/${id}`),
  products: (params) => get('/products', params),
  myProducts: (params) => get('/products/mine', params),
  product: (id) => get(`/products/${id}`),
  createProduct: (b) => post('/products', b),
  updateProduct: (id, b) => patch(`/products/${id}`, b),
  deleteProduct: (id) => del(`/products/${id}`),
  // reviews
  reviews: (id) => get(`/products/${id}/reviews`),
  saveReview: (id, b) => post(`/products/${id}/reviews`, b),
  deleteReview: (id) => del(`/products/${id}/reviews`),
  // inventory
  updateStock: (id, b) => patch(`/inventory/${id}/stock`, b),
  lowStock: () => get('/inventory/low-stock'),
  // cart & wishlist
  cart: () => get('/cart'),
  addToCart: (productId, quantity) => post('/cart/items', { productId, quantity }),
  setCartQty: (productId, quantity) => patch(`/cart/items/${productId}`, { quantity }),
  removeFromCart: (productId) => del(`/cart/items/${productId}`),
  clearCart: () => del('/cart'),
  wishlist: () => get('/wishlist'),
  addWishlist: (productId) => post('/wishlist', { productId }),
  removeWishlist: (productId) => del(`/wishlist/${productId}`),
  // orders
  checkout: (delivery) => post('/orders/checkout', { delivery }),
  orders: (params) => get('/orders', params),
  order: (id) => get(`/orders/${id}`),
  setOrderStatus: (id, status, note) => patch(`/orders/${id}/status`, { status, note }),
  cancelOrder: (id, note) => post(`/orders/${id}/cancel`, { note }),
  // reports
  salesSummary: (params) => get('/reports/sales-summary', params),
  bestSelling: (params) => get('/reports/best-selling', params),
  inventorySummary: () => get('/reports/inventory-summary')
};
