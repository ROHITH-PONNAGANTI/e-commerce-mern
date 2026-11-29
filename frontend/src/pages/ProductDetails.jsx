import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import ProductImage from '../components/ProductImage.jsx';
import ProductCard from '../components/ProductCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { productService } from '../services/endpoints.js';
import { getErrorMessage } from '../services/api.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from '../utils.js';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem, items, config } = useCart();
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQty(1);
    productService
      .get(id)
      .then(async ({ product: p }) => {
        if (!active) return;
        setProduct(p);
        const rel = await productService.list({ category: p.category, limit: 5 }).catch(() => ({ products: [] }));
        if (active) setRelated(rel.products.filter((x) => x._id !== p._id).slice(0, 4));
      })
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  if (loading) return <Loader text="Loading product..." className="py-5 my-5" />;
  if (error || !product) {
    return (
      <div className="container py-5">
        <EmptyState icon="bi-emoji-frown" title="Product not found" text={error || 'This product may have been removed.'}>
          <Link to="/products" className="btn btn-primary">Back to shop</Link>
        </EmptyState>
      </div>
    );
  }

  const inCart = items.find((i) => i.product._id === product._id)?.quantity || 0;
  const soldOut = product.stock <= 0;
  const maxQty = Math.max(product.stock, 1);
  const clamp = (n) => Math.max(1, Math.min(Number(n) || 1, maxQty));

  const add = (goToCart = false) => {
    const res = addItem(product, qty);
    if (res.ok) {
      toast.success(res.message);
      if (goToCart) navigate('/cart');
    } else toast.error(res.message);
  };

  return (
    <div className="container py-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/">Home</Link></li>
          <li className="breadcrumb-item"><Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <div className="row g-4 g-lg-5">
        <div className="col-md-6"><div className="detail-img"><ProductImage src={product.image} alt={product.name} loading="eager" /></div></div>
        <div className="col-md-6">
          <span className="badge text-bg-light border mb-2">{product.category}</span>
          {product.brand && <span className="text-muted ms-2 small">by {product.brand}</span>}
          <h1 className="h2 mt-1">{product.name}</h1>
          <div className="display-6 fw-bold price my-3">{formatPrice(product.price)}</div>
          <p className="text-muted" style={{ whiteSpace: 'pre-line' }}>{product.description}</p>

          <div className="mb-3">
            {soldOut ? (
              <span className="badge text-bg-danger fs-6"><i className="bi bi-x-circle me-1"></i>Out of stock</span>
            ) : product.stock <= config.lowStockThreshold ? (
              <span className="badge text-bg-warning fs-6"><i className="bi bi-exclamation-circle me-1"></i>Only {product.stock} left</span>
            ) : (
              <span className="badge text-bg-success fs-6"><i className="bi bi-check-circle me-1"></i>In stock ({product.stock} available)</span>
            )}
            {inCart > 0 && <span className="ms-2 small text-muted">{inCart} already in your cart</span>}
          </div>

          {!soldOut && (
            <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
              <div className="input-group qty-control">
                <button className="btn btn-outline-secondary" type="button" onClick={() => setQty(clamp(qty - 1))} aria-label="Decrease quantity"><i className="bi bi-dash"></i></button>
                <input className="form-control" type="number" min="1" max={maxQty} value={qty} onChange={(e) => setQty(clamp(e.target.value))} aria-label="Quantity" />
                <button className="btn btn-outline-secondary" type="button" onClick={() => setQty(clamp(qty + 1))} aria-label="Increase quantity"><i className="bi bi-plus"></i></button>
              </div>
            </div>
          )}

          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-primary btn-lg px-4" disabled={soldOut} onClick={() => add(false)}><i className="bi bi-cart-plus me-2"></i>Add to cart</button>
            <button className="btn btn-outline-primary btn-lg px-4" disabled={soldOut} onClick={() => add(true)}>Buy now</button>
          </div>

          <ul className="list-unstyled mt-4 small text-muted">
            <li className="mb-1"><i className="bi bi-truck me-2 text-primary"></i>Free shipping over {formatPrice(config.freeShippingThreshold)}</li>
            <li><i className="bi bi-cash-coin me-2 text-primary"></i>Pay on delivery</li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-5">
          <h2 className="h4 mb-3">You may also like</h2>
          <div className="row g-3 g-md-4">
            {related.map((p) => <div className="col-6 col-md-3" key={p._id}><ProductCard product={p} /></div>)}
          </div>
        </section>
      )}
    </div>
  );
}
