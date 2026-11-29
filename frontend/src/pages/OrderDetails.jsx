import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ProductImage from '../components/ProductImage.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { orderService } from '../services/endpoints.js';
import { getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatPrice, shortId } from '../utils.js';

const STEPS = [
  ['Pending', 'bi-receipt'],
  ['Processing', 'bi-gear'],
  ['Shipped', 'bi-truck'],
  ['Delivered', 'bi-house-check'],
];

export function OrderTimeline({ status }) {
  const idx = STEPS.findIndex(([s]) => s === status);
  return (
    <ol className="timeline">
      {STEPS.map(([s, icon], i) => (
        <li key={s} className={i <= idx ? 'done' : ''}>
          <div className="dot"><i className={`bi ${icon}`}></i></div>
          {s}
        </li>
      ))}
    </ol>
  );
}

export default function OrderDetails() {
  const { id } = useParams();
  const location = useLocation();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    orderService.get(id).then((r) => setOrder(r.order)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [id]);

  const cancel = async () => {
    setBusy(true);
    try {
      const r = await orderService.cancel(id);
      setOrder(r.order);
      toast.success('Order cancelled.');
      setConfirm(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader text="Loading order..." className="py-5 my-5" />;
  if (error || !order) {
    return (
      <div className="container py-5">
        <EmptyState icon="bi-exclamation-circle" title="Order not available" text={error}>
          <Link to="/orders" className="btn btn-primary">Back to my orders</Link>
        </EmptyState>
      </div>
    );
  }

  const a = order.shippingAddress;

  return (
    <div className="container py-4">
      {location.state?.placed && (
        <div className="alert alert-success d-flex align-items-center" role="alert">
          <i className="bi bi-check-circle-fill fs-4 me-3"></i>
          <div><strong>Thank you! Your order has been placed.</strong><div className="small">You'll pay on delivery. We'll keep this page updated as your order progresses.</div></div>
        </div>
      )}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Order #{shortId(order._id)}</h1>
          <small className="text-muted">Placed on {formatDate(order.createdAt, true)}</small>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <StatusBadge status={order.status} />
          {order.status === 'Pending' && <button className="btn btn-outline-danger btn-sm" onClick={() => setConfirm(true)}><i className="bi bi-x-circle me-1"></i>Cancel order</button>}
        </div>
      </div>

      {order.status !== 'Cancelled' ? (
        <div className="card border-0 shadow-sm mb-4"><div className="card-body py-4"><OrderTimeline status={order.status} /></div></div>
      ) : (
        <div className="alert alert-danger"><i className="bi bi-x-octagon me-2"></i>This order was cancelled{order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ''}. Reserved stock has been released.</div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold">Items</div>
            <ul className="list-group list-group-flush">
              {order.items.map((i) => (
                <li className="list-group-item d-flex align-items-center gap-3 p-3" key={i.product}>
                  <ProductImage className="cart-thumb" src={i.image} alt={i.name} />
                  <div className="flex-grow-1">
                    <Link to={`/products/${i.product}`} className="fw-semibold text-decoration-none text-dark">{i.name}</Link>
                    <div className="small text-muted">Qty {i.quantity} × {formatPrice(i.price)}</div>
                  </div>
                  <div className="fw-bold">{formatPrice(i.price * i.quantity)}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <h2 className="h6 text-uppercase text-muted">Shipping to</h2>
              <address className="mb-0">
                <strong>{a.fullName}</strong><br />{a.address}<br />{a.city}, {a.state} {a.postalCode}<br />{a.country}<br />
                <i className="bi bi-telephone me-1"></i>{a.phone}
              </address>
            </div>
          </div>
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h2 className="h6 text-uppercase text-muted">Payment summary</h2>
              <div className="d-flex justify-content-between"><span>Items</span><span>{formatPrice(order.itemsPrice)}</span></div>
              <div className="d-flex justify-content-between"><span>Shipping</span><span>{order.shippingPrice === 0 ? 'Free' : formatPrice(order.shippingPrice)}</span></div>
              <div className="d-flex justify-content-between"><span>Tax</span><span>{formatPrice(order.taxPrice)}</span></div>
              <hr />
              <div className="d-flex justify-content-between fw-bold fs-5"><span>Total</span><span>{formatPrice(order.total)}</span></div>
              <div className="small text-muted mt-2"><i className="bi bi-cash-coin me-1"></i>Cash on delivery</div>
            </div>
          </div>
        </div>
      </div>
      <Link to="/orders" className="btn btn-link ps-0 mt-3"><i className="bi bi-arrow-left me-1"></i>All orders</Link>

      <ConfirmModal show={confirm} title="Cancel this order?" message="Your order will be cancelled and the items returned to stock. This can't be undone." confirmText="Yes, cancel order" busy={busy} onConfirm={cancel} onClose={() => setConfirm(false)} />
    </div>
  );
}
