import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { orderService } from '../services/endpoints.js';
import { getErrorMessage } from '../services/api.js';
import { formatDate, formatPrice, shortId } from '../utils.js';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    orderService.mine().then((r) => setOrders(r.orders)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading your orders..." className="py-5 my-5" />;

  return (
    <div className="container py-4">
      <h1 className="h2 mb-4">My orders</h1>
      {error && <div className="alert alert-danger">{error}</div>}
      {!error && orders.length === 0 ? (
        <EmptyState icon="bi-box-seam" title="No orders yet" text="When you place an order it will show up here.">
          <Link to="/products" className="btn btn-primary">Start shopping</Link>
        </EmptyState>
      ) : (
        <div className="row g-3">
          {orders.map((o) => (
            <div className="col-12" key={o._id}>
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div>
                      <div className="fw-semibold">Order #{shortId(o._id)}</div>
                      <small className="text-muted">Placed on {formatDate(o.createdAt, true)}</small>
                    </div>
                    <div className="d-flex align-items-center gap-3">
                      <StatusBadge status={o.status} />
                      <span className="fw-bold">{formatPrice(o.total)}</span>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                    <div className="d-flex gap-2 align-items-center">
                      {o.items.slice(0, 4).map((i) => <ProductImage key={i.product} className="thumb-sm" src={i.image} alt={i.name} title={i.name} />)}
                      {o.items.length > 4 && <span className="text-muted small">+{o.items.length - 4} more</span>}
                      <span className="text-muted small ms-1">{o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</span>
                    </div>
                    <Link to={`/orders/${o._id}`} className="btn btn-outline-primary btn-sm">View details<i className="bi bi-arrow-right ms-1"></i></Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
