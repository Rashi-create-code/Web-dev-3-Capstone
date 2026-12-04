import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Stars } from './ui';

export function ProductImage({ product, className = '' }) {
  const [broken, setBroken] = useState(false);
  if (!product.imageUrl || broken) {
    return <div className={`img-fallback ${className}`}>{product.name?.[0] || '?'}</div>;
  }
  return <img className={className} src={product.imageUrl} alt={product.name} loading="lazy" onError={() => setBroken(true)} />;
}

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { isCustomer, inWishlist, toggleWishlist, addToCart } = useShop();
  const navigate = useNavigate();
  const out = product.stock === 0;
  const low = !out && product.stock <= product.lowStockThreshold;

  const needLogin = () => navigate('/login', { state: { from: '/' } });

  return (
    <article className="card product">
      <Link to={`/product/${product._id}`} className="thumb">
        <ProductImage product={product} />
        {out && <span className="tag out">Sold out</span>}
        {low && <span className="tag low">Only {product.stock} left</span>}
      </Link>
      {(isCustomer || !user) && (
        <button
          className={`heart ${inWishlist(product._id) ? 'on' : ''}`}
          aria-label={inWishlist(product._id) ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => (user ? toggleWishlist(product._id) : needLogin())}
        >
          {inWishlist(product._id) ? '♥' : '♡'}
        </button>
      )}
      <div className="body">
        <small className="muted">{product.category?.name}</small>
        <Link to={`/product/${product._id}`} className="title">{product.name}</Link>
        <Stars value={product.ratingAvg} count={product.ratingCount} size={14} />
        <div className="row between">
          <strong className="price">${product.price}</strong>
          {(isCustomer || !user) && (
            <button
              className="btn sm"
              disabled={out}
              onClick={() => (user ? addToCart(product._id, 1) : needLogin())}
            >
              {out ? 'Unavailable' : 'Add to cart'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
