import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils.js';

export default function Footer() {
  const { config } = useCart();
  return (
    <footer className="site-footer mt-5 pt-5 pb-4">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3 text-white fw-bold fs-5">
              <span className="brand-mark"><i className="bi bi-bag-heart-fill"></i></span>Shopverse
            </div>
            <p className="small mb-0">Quality products, fair prices and fast delivery. Free shipping on orders over {formatPrice(config.freeShippingThreshold)}.</p>
          </div>
          <div className="col-6 col-lg-2 offset-lg-2">
            <h6>Shop</h6>
            <ul className="list-unstyled small mb-0">
              <li className="mb-2"><Link to="/products">All products</Link></li>
              <li className="mb-2"><Link to="/products?category=Electronics">Electronics</Link></li>
              <li className="mb-2"><Link to="/products?category=Fashion">Fashion</Link></li>
              <li><Link to="/products?category=Sports">Sports</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6>Account</h6>
            <ul className="list-unstyled small mb-0">
              <li className="mb-2"><Link to="/login">Login</Link></li>
              <li className="mb-2"><Link to="/register">Create account</Link></li>
              <li className="mb-2"><Link to="/orders">Order history</Link></li>
              <li><Link to="/cart">Cart</Link></li>
            </ul>
          </div>
          <div className="col-lg-2">
            <h6>Payment</h6>
            <p className="small mb-0"><i className="bi bi-cash-coin me-2"></i>Cash on delivery</p>
          </div>
        </div>
        <hr className="border-secondary mt-4" />
        <p className="small text-center mb-0">&copy; {new Date().getFullYear()} Shopverse. Built with MongoDB, Express, React and Node.</p>
      </div>
    </footer>
  );
}
