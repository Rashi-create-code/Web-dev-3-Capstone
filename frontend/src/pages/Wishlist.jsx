import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';
import { Empty } from '../components/ui';

export default function Wishlist() {
  const { wishlist } = useShop();
  return (
    <div className="container">
      <h1>Your wishlist</h1>
      {wishlist.length === 0 ? (
        <Empty title="Nothing saved yet">Tap the heart on any product to keep it here.<br /><br /><Link to="/" className="btn">Browse products</Link></Empty>
      ) : (
        <div className="grid">{wishlist.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      )}
    </div>
  );
}
