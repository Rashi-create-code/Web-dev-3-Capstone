import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api, BASE_URL, setAuthLostHandler, tokens } from '../api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!tokens.access);
  const toast = useToast();
  const socketRef = useRef(null);

  const clearSession = useCallback(() => {
    tokens.clear();
    setUser(null);
  }, []);

  // restore session on page load
  useEffect(() => {
    setAuthLostHandler(clearSession);
    if (!tokens.access) return;
    api.me()
      .then((r) => setUser(r.data.user))
      .catch(() => clearSession())
      .finally(() => setLoading(false));
  }, [clearSession]);

  // real-time notifications (Socket.IO) while logged in
  useEffect(() => {
    if (!user || !tokens.access) return undefined;
    const socket = io(BASE_URL, { auth: { token: tokens.access }, transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('order:new', (d) => toast.info(`New order received (${d.itemsCount} item${d.itemsCount === 1 ? '' : 's'})`));
    socket.on('order:status', (d) => toast.info(`Order ${String(d.orderId).slice(-6)} is now ${d.status}`));
    socket.on('stock:low', (d) => toast.error(`Low stock: ${d.name} (${d.currentStock} left)`));
    return () => socket.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const login = async (email, password) => {
    const r = await api.login({ email, password });
    tokens.set(r.data);
    setUser(r.data.user);
    return r.data.user;
  };

  const register = async (form) => {
    await api.register(form);
    return login(form.email, form.password);
  };

  const logout = async () => {
    try { await api.logout(tokens.refresh); } catch { /* ignore */ }
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
