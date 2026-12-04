import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

// Keeps the customer's cart and wishlist in sync so the navbar badges and hearts stay correct.
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState({ items: [], totalCents: 0, total: '0.00', warnings: [] });
  const [wishlist, setWishlist] = useState([]);
  const isCustomer = user?.role === 'customer';

  const refreshCart = useCallback(async () => {
    if (!isCustomer) return;
    const r = await api.cart();
    setCart(r.data);
  }, [isCustomer]);

  const refreshWishlist = useCallback(async () => {
    if (!isCustomer) return;
    const r = await api.wishlist();
    setWishlist(r.data.products);
  }, [isCustomer]);

  useEffect(() => {
    if (isCustomer) {
      refreshCart().catch(() => {});
      refreshWishlist().catch(() => {});
    } else {
      setCart({ items: [], totalCents: 0, total: '0.00', warnings: [] });
      setWishlist([]);
    }
  }, [isCustomer, refreshCart, refreshWishlist]);

  const wrap = async (fn, okMessage) => {
    try {
      await fn();
      if (okMessage) toast.success(okMessage);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const addToCart = (productId, qty = 1) =>
    wrap(async () => { await api.addToCart(productId, qty); await refreshCart(); }, 'Added to cart');
  const setQty = (productId, qty) =>
    wrap(async () => { await api.setCartQty(productId, qty); await refreshCart(); });
  const removeItem = (productId) =>
    wrap(async () => { await api.removeFromCart(productId); await refreshCart(); }, 'Removed from cart');
  const clearCart = () => wrap(async () => { await api.clearCart(); await refreshCart(); });

  const inWishlist = (id) => wishlist.some((p) => p._id === id);
  const toggleWishlist = (id) =>
    wrap(async () => {
      if (inWishlist(id)) { await api.removeWishlist(id); toast.info('Removed from wishlist'); }
      else { await api.addWishlist(id); toast.success('Saved to wishlist'); }
      await refreshWishlist();
    });

  const cartCount = cart.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <ShopContext.Provider
      value={{ cart, cartCount, wishlist, inWishlist, toggleWishlist, addToCart, setQty, removeItem, clearCart, refreshCart, isCustomer }}
    >
      {children}
    </ShopContext.Provider>
  );
}
