import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [term, setTerm] = useState('');
  const menuRef = useRef(null);

  // Close menus on navigation
  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname, location.search]);

  // Close the user menu when clicking elsewhere
  useEffect(() => {
    if (!menu) return undefined;
    const onDoc = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menu]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/products${term.trim() ? `?search=${encodeURIComponent(term.trim())}` : ''}`);
    setTerm('');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar navbar-expand-lg site-navbar sticky-top py-2">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold" to="/">
          <span className="brand-mark"><i className="bi bi-bag-heart-fill"></i></span>
          Shopverse
        </Link>

        <div className="d-flex align-items-center gap-2 order-lg-last">
          <Link to="/cart" className="btn btn-outline-primary position-relative" aria-label="Cart">
            <i className="bi bi-cart3"></i>
            {count > 0 && (
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger cart-badge">{count}</span>
            )}
          </Link>
          <button className="navbar-toggler" type="button" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span className="navbar-toggler-icon"></span>
          </button>
        </div>

        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">
            <li className="nav-item"><NavLink className="nav-link" to="/" end>Home</NavLink></li>
            <li className="nav-item"><NavLink className="nav-link" to="/products">Shop</NavLink></li>
            {user && !isAdmin && <li className="nav-item"><NavLink className="nav-link" to="/orders">My Orders</NavLink></li>}
            {isAdmin && <li className="nav-item"><NavLink className="nav-link" to="/admin"><i className="bi bi-speedometer2 me-1"></i>Admin</NavLink></li>}
          </ul>

          <form className="d-flex me-lg-3 mb-2 mb-lg-0" role="search" onSubmit={submit}>
            <div className="input-group">
              <input className="form-control" type="search" placeholder="Search products..." aria-label="Search" value={term} onChange={(e) => setTerm(e.target.value)} />
              <button className="btn btn-primary" type="submit" aria-label="Search"><i className="bi bi-search"></i></button>
            </div>
          </form>

          {user ? (
            <div className="dropdown" ref={menuRef}>
              <button className="btn btn-light d-flex align-items-center gap-2 w-100" type="button" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                <i className="bi bi-person-circle fs-5 text-primary"></i>
                <span className="text-truncate" style={{ maxWidth: 120 }}>{user.name.split(' ')[0]}</span>
                {isAdmin && <span className="badge text-bg-primary">Admin</span>}
              </button>
              <ul className={`dropdown-menu dropdown-menu-end shadow border-0 ${menu ? 'show' : ''}`} data-bs-popper="static">
                <li><span className="dropdown-item-text small text-muted">{user.email}</span></li>
                <li><hr className="dropdown-divider" /></li>
                {!isAdmin && <li><Link className="dropdown-item" to="/orders"><i className="bi bi-box-seam me-2"></i>My orders</Link></li>}
                {isAdmin && <li><Link className="dropdown-item" to="/admin"><i className="bi bi-speedometer2 me-2"></i>Dashboard</Link></li>}
                <li><button className="dropdown-item text-danger" onClick={handleLogout}><i className="bi bi-box-arrow-right me-2"></i>Logout</button></li>
              </ul>
            </div>
          ) : (
            <div className="d-flex gap-2">
              <Link className="btn btn-outline-primary flex-fill" to="/login">Login</Link>
              <Link className="btn btn-primary flex-fill" to="/register">Sign up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
