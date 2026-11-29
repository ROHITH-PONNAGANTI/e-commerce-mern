import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductImage from '../components/ProductImage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatPrice } from '../utils.js';

export function OrderSummary({ children }) {
  const { count, itemsPrice, shippingPrice, taxPrice, total, config } = useCart();
  return (
    <div className="card border-0 shadow-sm sticky-summary">
      <div className="card-body">
        <h2 className="h5 mb-3">Order summary</h2>
        <div className="d-flex justify-content-between mb-2"><span className="text-muted">Items ({count})</span><span>{formatPrice(itemsPrice)}</span></div>
        <div className="d-flex justify-content-between mb-2">
          <span className="text-muted">Shipping</span>
          <span>{shippingPrice === 0 ? <span className="text-success">Free</span> : formatPrice(shippingPrice)}</span>
        </div>
        <div className="d-flex justify-content-between mb-2"><span className="text-muted">Tax ({Math.round(config.taxRate * 1000) / 10}%)</span><span>{formatPrice(taxPrice)}</span></div>
        {shippingPrice > 0 && itemsPrice > 0 && (
          <div className="alert alert-info py-2 small mb-2">Add {formatPrice(config.freeShippingThreshold - itemsPrice)} more for free shipping.</div>
        )}
        <hr />
        <div className="d-flex justify-content-between fs-5 fw-bold mb-3"><span>Total</span><span>{formatPrice(total)}</span></div>
        {children}
      </div>
    </div>
  );
}

export default function Cart() {
  const { items, updateQuantity, removeItem, clearCart, syncCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  // Refresh stock/prices once when the cart is opened.
  useEffect(() => {
    syncCart().then((notices) => notices.forEach((n) => toast.info(n)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0) {
    return (
      <div className="container py-5">
        <EmptyState icon="bi-cart-x" title="Your cart is empty" text="Looks like you haven't added anything yet.">
          <Link to="/products" className="btn btn-primary btn-lg">Start shopping</Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h2 mb-0">Shopping cart</h1>
        <button className="btn btn-sm btn-outline-danger" onClick={clearCart}><i className="bi bi-trash me-1"></i>Clear cart</button>
      </div>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <ul className="list-group list-group-flush">
              {items.map(({ product, quantity }) => (
                <li className="list-group-item p-3" key={product._id}>
                  <div className="d-flex gap-3">
                    <Link to={`/products/${product._id}`}><ProductImage className="cart-thumb" src={product.image} alt={product.name} /></Link>
                    <div className="flex-grow-1">
                      <div className="d-flex justify-content-between gap-2">
                        <div>
                          <Link to={`/products/${product._id}`} className="fw-semibold text-decoration-none text-dark">{product.name}</Link>
                          <div className="small text-muted">{product.category}</div>
                        </div>
                        <button className="btn btn-sm btn-link text-danger p-0 align-self-start" onClick={() => removeItem(product._id)} aria-label={`Remove ${product.name}`}><i className="bi bi-x-lg"></i></button>
                      </div>
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
                        <div className="input-group input-group-sm qty-control" style={{ maxWidth: 130 }}>
                          <button className="btn btn-outline-secondary" onClick={() => updateQuantity(product._id, quantity - 1)} disabled={quantity <= 1} aria-label="Decrease"><i className="bi bi-dash"></i></button>
                          <input className="form-control" readOnly value={quantity} aria-label="Quantity" />
                          <button className="btn btn-outline-secondary" onClick={() => updateQuantity(product._id, quantity + 1)} disabled={quantity >= product.stock} aria-label="Increase"><i className="bi bi-plus"></i></button>
                        </div>
                        <div className="text-end">
                          <div className="fw-bold">{formatPrice(product.price * quantity)}</div>
                          <small className="text-muted">{formatPrice(product.price)} each</small>
                        </div>
                      </div>
                      {quantity >= product.stock && <small className="text-warning-emphasis">Maximum available quantity ({product.stock})</small>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <Link to="/products" className="btn btn-link mt-2 ps-0"><i className="bi bi-arrow-left me-1"></i>Continue shopping</Link>
        </div>
        <div className="col-lg-4">
          <OrderSummary>
            <button className="btn btn-primary w-100 btn-lg" onClick={() => navigate('/checkout')}>Proceed to checkout<i className="bi bi-arrow-right ms-2"></i></button>
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
