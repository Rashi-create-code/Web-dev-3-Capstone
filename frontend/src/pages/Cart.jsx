import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { Empty } from '../components/ui';
import { money } from '../utils/format';

export default function Cart() {
  const { cart, setQty, removeItem, clearCart } = useShop();

  if (cart.items.length === 0) {
    return (
      <div className="container">
        <Empty title="Your cart is empty"><Link to="/" className="btn">Start shopping</Link></Empty>
      </div>
    );
  }

  const blocked = cart.warnings.length > 0;

  return (
    <div className="container narrow">
      <div className="row between"><h1>Your cart</h1><button className="btn ghost sm" onClick={clearCart}>Clear cart</button></div>
      {blocked && (
        <div className="notice warn">
          {cart.warnings.map((w) => <p key={w}>{w}</p>)}
          <p>Update these items before checking out.</p>
        </div>
      )}
      <div className="card list">
        {cart.items.map((i) => (
          <div className="line" key={i.product._id}>
            <div className="grow">
              <Link to={`/product/${i.product._id}`} className="title">{i.product.name}</Link>
              <small className="muted">${i.product.price} each · {i.product.stock} in stock</small>
            </div>
            <div className="stepper">
              <button aria-label="Decrease" disabled={i.quantity <= 1} onClick={() => setQty(i.product._id, i.quantity - 1)}>−</button>
              <span>{i.quantity}</span>
              <button aria-label="Increase" disabled={i.quantity >= i.product.stock} onClick={() => setQty(i.product._id, i.quantity + 1)}>+</button>
            </div>
            <strong className="line-total">${i.lineTotal}</strong>
            <button className="btn ghost sm" onClick={() => removeItem(i.product._id)}>Remove</button>
          </div>
        ))}
      </div>
      <div className="card summary">
        <div className="row between"><span>Total</span><strong className="big-price">${cart.total}</strong></div>
        <p className="muted">Payment is simulated, so no real money is charged.</p>
        <Link to="/checkout" className={`btn block ${blocked ? 'disabled' : ''}`} aria-disabled={blocked} onClick={(e) => blocked && e.preventDefault()}>
          Proceed to checkout
        </Link>
      </div>
    </div>
  );
}
