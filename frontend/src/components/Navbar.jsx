import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, wishlist, isCustomer } = useShop();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand">Cartly</Link>
        <nav>
          <NavLink to="/" end>Shop</NavLink>
          {isCustomer && (
            <>
              <NavLink to="/wishlist">Wishlist{wishlist.length > 0 && <b className="pill">{wishlist.length}</b>}</NavLink>
              <NavLink to="/cart">Cart{cartCount > 0 && <b className="pill">{cartCount}</b>}</NavLink>
              <NavLink to="/orders">My orders</NavLink>
            </>
          )}
          {user && (user.role === 'seller' || user.role === 'admin') && (
            <NavLink to="/dashboard">{user.role === 'admin' ? 'Admin panel' : 'Seller panel'}</NavLink>
          )}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <Link to="/profile" className="who">{user.name.split(' ')[0]} <small>{user.role}</small></Link>
              <button className="btn ghost sm" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn ghost sm">Log in</Link>
              <Link to="/register" className="btn sm">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
