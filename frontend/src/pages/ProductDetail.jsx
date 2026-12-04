import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import { ProductImage } from '../components/ProductCard';
import { Empty, Loader, Stars, StarInput } from '../components/ui';
import { dateText } from '../utils/format';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { isCustomer, inWishlist, toggleWishlist, addToCart } = useShop();
  const toast = useToast();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const load = async () => {
    try {
      const [p, r] = await Promise.all([api.product(id), api.reviews(id)]);
      setProduct(p.data.product);
      setReviews(r.data.reviews);
      const mine = r.data.reviews.find((x) => x.user?._id === user?._id);
      if (mine) { setRating(mine.rating); setComment(mine.comment); }
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id, user?._id]);

  if (error) return <div className="container"><Empty title="Product not found">{error}</Empty></div>;
  if (!product) return <div className="container"><Loader /></div>;

  const out = product.stock === 0 || !product.isActive;
  const myReview = reviews.find((x) => x.user?._id === user?._id);

  const needLogin = () => navigate('/login', { state: { from: `/product/${id}` } });

  const submitReview = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error('Choose a star rating first');
    try {
      await api.saveReview(id, { rating, comment });
      toast.success('Thanks, your review is saved');
      load();
    } catch (err) { toast.error(err.message); }
  };

  const removeReview = async () => {
    try {
      await api.deleteReview(id);
      setRating(0); setComment('');
      toast.info('Review deleted');
      load();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="container">
      <p className="crumbs"><Link to="/">Shop</Link> / {product.category?.name}</p>
      <div className="detail">
        <ProductImage product={product} className="detail-img" />
        <div className="detail-info">
          <h1>{product.name}</h1>
          <Stars value={product.ratingAvg} count={product.ratingCount} />
          <p className="big-price">${product.price}</p>
          <p>{product.description}</p>
          <p className="muted">Sold by {product.seller?.name} · {product.soldCount} sold</p>
          <p className={out ? 'danger' : product.stock <= product.lowStockThreshold ? 'warn' : 'ok'}>
            {out ? 'Currently unavailable' : product.stock <= product.lowStockThreshold ? `Hurry, only ${product.stock} left` : `${product.stock} in stock`}
          </p>
          {(isCustomer || !user) && (
            <div className="row gap">
              <input type="number" min="1" max={product.stock || 1} value={qty} className="qty" aria-label="Quantity"
                onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))} />
              <button className="btn" disabled={out} onClick={() => (user ? addToCart(product._id, qty) : needLogin())}>Add to cart</button>
              <button className="btn ghost" onClick={() => (user ? toggleWishlist(product._id) : needLogin())}>
                {inWishlist(product._id) ? '♥ Saved' : '♡ Save'}
              </button>
            </div>
          )}
        </div>
      </div>

      <section className="reviews">
        <h2>Customer reviews</h2>
        {isCustomer && (
          <form className="card review-form" onSubmit={submitReview}>
            <h3>{myReview ? 'Edit your review' : 'Write a review'}</h3>
            <StarInput value={rating} onChange={setRating} />
            <textarea rows="3" maxLength="1000" placeholder="What did you think of this product?" value={comment} onChange={(e) => setComment(e.target.value)} />
            <div className="row gap">
              <button className="btn" type="submit">{myReview ? 'Update review' : 'Post review'}</button>
              {myReview && <button type="button" className="btn ghost" onClick={removeReview}>Delete review</button>}
            </div>
          </form>
        )}
        {reviews.length === 0 ? <Empty title="No reviews yet">Be the first to share your thoughts.</Empty> : (
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r._id} className="card">
                <div className="row between"><strong>{r.user?.name || 'Customer'}</strong><small className="muted">{dateText(r.createdAt)}</small></div>
                <Stars value={r.rating} size={14} />
                {r.comment && <p>{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
