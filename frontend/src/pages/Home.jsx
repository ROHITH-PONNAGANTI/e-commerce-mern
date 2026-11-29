import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';
import { productService } from '../services/endpoints.js';
import { getErrorMessage } from '../services/api.js';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils.js';

const TILE_STYLE = {
  Electronics: { icon: 'bi-headphones', grad: 'linear-gradient(135deg,#4f46e5,#06b6d4)' },
  Fashion: { icon: 'bi-handbag', grad: 'linear-gradient(135deg,#db2777,#f59e0b)' },
  'Home & Kitchen': { icon: 'bi-house-heart', grad: 'linear-gradient(135deg,#059669,#84cc16)' },
  Sports: { icon: 'bi-trophy', grad: 'linear-gradient(135deg,#ea580c,#facc15)' },
  'Books & Stationery': { icon: 'bi-journal-bookmark', grad: 'linear-gradient(135deg,#7c3aed,#ec4899)' },
};
const FALLBACK_TILE = { icon: 'bi-tag', grad: 'linear-gradient(135deg,#334155,#64748b)' };

export default function Home() {
  const { config } = useCart();
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([productService.list({ featured: true, limit: 8 }), productService.categories()])
      .then(([p, c]) => {
        if (!active) return;
        setFeatured(p.products);
        setCategories(c.categories);
      })
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <div className="container pt-4">
      <section className="hero p-4 p-md-5 mb-5">
        <div className="row align-items-center position-relative" style={{ zIndex: 1 }}>
          <div className="col-md-7">
            <span className="badge hero-badge rounded-pill px-3 py-2 mb-3"><i className="bi bi-stars me-1"></i>New season picks are in</span>
            <h1 className="display-5 fw-bold mb-3">Everything you love, delivered to your door.</h1>
            <p className="lead mb-4">Discover electronics, fashion, home essentials and more at honest prices. Free shipping on orders over {formatPrice(config.freeShippingThreshold)}.</p>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/products" className="btn btn-light btn-lg px-4 fw-semibold"><i className="bi bi-bag me-2"></i>Shop now</Link>
              <Link to="/products?sort=price_asc" className="btn btn-outline-light btn-lg px-4">Best prices</Link>
            </div>
          </div>
          <div className="col-md-5 d-none d-md-flex justify-content-center gap-3 hero-emoji" aria-hidden="true">
            <span>🎧</span><span>👟</span><span>☕</span>
          </div>
        </div>
      </section>

      <section className="row g-3 mb-5">
        {[
          ['bi-truck', 'Free shipping', `On orders over ${formatPrice(config.freeShippingThreshold)}`],
          ['bi-shield-check', 'Secure accounts', 'Encrypted passwords & JWT sessions'],
          ['bi-box-seam', 'Live stock', 'Real-time availability on every item'],
          ['bi-cash-coin', 'Pay on delivery', 'No card details required'],
        ].map(([icon, title, text]) => (
          <div className="col-6 col-lg-3" key={title}>
            <div className="d-flex align-items-center gap-3 bg-white rounded-4 p-3 h-100 shadow-sm">
              <div className="feature-icon"><i className={`bi ${icon}`}></i></div>
              <div><div className="fw-semibold">{title}</div><small className="text-muted">{text}</small></div>
            </div>
          </div>
        ))}
      </section>

      {error && <div className="alert alert-danger">{error}</div>}

      {categories.length > 0 && (
        <section className="mb-5">
          <div className="d-flex justify-content-between align-items-end mb-3">
            <h2 className="h3 mb-0">Shop by category</h2>
            <Link to="/products" className="small">View all <i className="bi bi-arrow-right"></i></Link>
          </div>
          <div className="row g-3">
            {categories.map((c) => {
              const t = TILE_STYLE[c] || FALLBACK_TILE;
              return (
                <div className="col-6 col-md-4 col-lg" key={c}>
                  <Link to={`/products?category=${encodeURIComponent(c)}`} className="category-tile" style={{ background: t.grad }}>
                    <i className={`bi ${t.icon} tile-icon d-block mb-2`}></i>
                    <span className="fw-semibold">{c}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <div className="d-flex justify-content-between align-items-end mb-3">
          <h2 className="h3 mb-0">Featured products</h2>
          <Link to="/products" className="small">Browse catalogue <i className="bi bi-arrow-right"></i></Link>
        </div>
        {loading ? (
          <Loader text="Loading products..." />
        ) : featured.length === 0 ? (
          <p className="text-muted">No featured products yet.</p>
        ) : (
          <div className="row g-3 g-md-4">
            {featured.map((p) => (
              <div className="col-6 col-md-4 col-lg-3" key={p._id}><ProductCard product={p} /></div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
