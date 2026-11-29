import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { orderService } from '../services/endpoints.js';
import { getErrorMessage } from '../services/api.js';
import ProductImage from '../components/ProductImage.jsx';
import { OrderSummary } from './Cart.jsx';
import { formatPrice } from '../utils.js';

const FIELDS = [
  ['fullName', 'Full name', 'col-12', 'text', 'name'],
  ['phone', 'Phone number', 'col-md-6', 'tel', 'tel'],
  ['postalCode', 'Postal / ZIP code', 'col-md-6', 'text', 'postal-code'],
  ['address', 'Street address', 'col-12', 'text', 'street-address'],
  ['city', 'City', 'col-md-4', 'text', 'address-level2'],
  ['state', 'State / Province', 'col-md-4', 'text', 'address-level1'],
  ['country', 'Country', 'col-md-4', 'text', 'country-name'],
];

const validate = (f) => {
  const e = {};
  FIELDS.forEach(([k, label]) => { if (!String(f[k]).trim()) e[k] = `${label} is required.`; });
  if (f.phone && !/^[0-9+\-()\s]{7,20}$/.test(f.phone)) e.phone = 'Enter a valid phone number.';
  return e;
};

export default function Checkout() {
  const { user } = useAuth();
  const { items, clearCart, syncCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: user?.name || '', phone: '', address: '', city: '', state: '', postalCode: '', country: 'United States' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    syncCart().then((n) => n.forEach((m) => toast.info(m)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0 && !submitting) return <Navigate to="/cart" replace />;

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: undefined });
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const { order } = await orderService.create({
        items: items.map((i) => ({ product: i.product._id, quantity: i.quantity })),
        shippingAddress: Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])),
        paymentMethod: 'COD',
      });
      clearCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${order._id}`, { state: { placed: true }, replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
      const notices = await syncCart(); // refresh stock so the shopper sees what changed
      notices.forEach((m) => toast.info(m));
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4">
      <h1 className="h2 mb-4">Checkout</h1>
      <form onSubmit={submit} noValidate>
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h2 className="h5 mb-3"><i className="bi bi-geo-alt text-primary me-2"></i>Shipping address</h2>
                {serverError && <div className="alert alert-danger" role="alert"><i className="bi bi-exclamation-triangle me-2"></i>{serverError} <Link to="/cart" className="alert-link">Review cart</Link></div>}
                <div className="row g-3">
                  {FIELDS.map(([name, label, col, type, auto]) => (
                    <div className={col} key={name}>
                      <label className="form-label" htmlFor={name}>{label}</label>
                      <input id={name} name={name} type={type} autoComplete={auto} className={`form-control ${errors[name] ? 'is-invalid' : ''}`} value={form[name]} onChange={change} />
                      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h2 className="h5 mb-3"><i className="bi bi-wallet2 text-primary me-2"></i>Payment method</h2>
                <div className="form-check border rounded-3 p-3 ps-5">
                  <input className="form-check-input" type="radio" id="cod" checked readOnly />
                  <label className="form-check-label w-100" htmlFor="cod"><strong>Cash on delivery</strong><div className="small text-muted">Pay with cash when your order arrives.</div></label>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <h2 className="h5 mb-3"><i className="bi bi-bag-check text-primary me-2"></i>Review items</h2>
                {items.map(({ product, quantity }) => (
                  <div className="d-flex align-items-center gap-3 py-2 border-bottom" key={product._id}>
                    <ProductImage className="thumb-sm" src={product.image} alt={product.name} />
                    <div className="flex-grow-1"><div className="fw-semibold">{product.name}</div><small className="text-muted">Qty {quantity} × {formatPrice(product.price)}</small></div>
                    <div className="fw-semibold">{formatPrice(product.price * quantity)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <OrderSummary>
              <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
                {submitting ? <><span className="spinner-border spinner-border-sm me-2"></span>Placing order...</> : <><i className="bi bi-check2-circle me-2"></i>Place order</>}
              </button>
              <p className="small text-muted text-center mt-2 mb-0">Stock is verified when you place the order.</p>
            </OrderSummary>
          </div>
        </div>
      </form>
    </div>
  );
}
