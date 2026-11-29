import { useCallback, useEffect, useState } from 'react';
import Loader from '../../components/Loader.jsx';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { orderService } from '../../services/endpoints.js';
import { getErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ORDER_STATUSES, formatDate, formatPrice, shortId } from '../../utils.js';

export default function AdminOrders() {
  const toast = useToast();
  const [data, setData] = useState({ orders: [], page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await orderService.all({ page, limit: 10, status: status || undefined }));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, status, toast]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (order, next) => {
    if (next === order.status) return;
    setUpdating(order._id);
    try {
      const { order: updated } = await orderService.updateStatus(order._id, next);
      setData((d) => ({ ...d, orders: d.orders.map((o) => (o._id === updated._id ? updated : o)) }));
      setSelected((s) => (s && s._id === updated._id ? updated : s));
      toast.success(`Order #${shortId(order._id)} marked ${next}.`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setUpdating(null);
    }
  };

  const locked = (o) => o.status === 'Delivered' || o.status === 'Cancelled';

  const statusSelect = (order) => (
    <select className="form-select form-select-sm" style={{ minWidth: 130 }} value={order.status} disabled={locked(order) || updating === order._id} onChange={(e) => changeStatus(order, e.target.value)} aria-label={`Status of order ${shortId(order._id)}`}>
      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Orders <small className="text-muted fs-6">({data.total})</small></h1>
        <select className="form-select w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card stat-card">
        {loading ? <Loader /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light"><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th className="text-end">Details</th></tr></thead>
              <tbody>
                {data.orders.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">No orders found.</td></tr>}
                {data.orders.map((o) => (
                  <tr key={o._id}>
                    <td className="fw-semibold">#{shortId(o._id)}</td>
                    <td><div>{o.user?.name || 'Deleted user'}</div><small className="text-muted">{o.user?.email}</small></td>
                    <td className="text-nowrap">{formatDate(o.createdAt)}</td>
                    <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td>{formatPrice(o.total)}</td>
                    <td>{statusSelect(o)}</td>
                    <td className="text-end"><button className="btn btn-sm btn-outline-primary" onClick={() => setSelected(o)} aria-label="View order"><i className="bi bi-eye"></i></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />

      <Modal show={Boolean(selected)} title={selected ? `Order #${shortId(selected._id)}` : ''} onClose={() => setSelected(null)} size="modal-lg">
        {selected && (
          <>
            <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
              <div><div className="fw-semibold">{selected.user?.name}</div><small className="text-muted">{selected.user?.email}</small><div className="small text-muted">{formatDate(selected.createdAt, true)}</div></div>
              <div className="d-flex align-items-center gap-2"><StatusBadge status={selected.status} />{statusSelect(selected)}</div>
            </div>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <div className="small text-uppercase text-muted mb-1">Shipping address</div>
                <address className="mb-0 small">
                  <strong>{selected.shippingAddress.fullName}</strong><br />{selected.shippingAddress.address}<br />
                  {selected.shippingAddress.city}, {selected.shippingAddress.state} {selected.shippingAddress.postalCode}<br />{selected.shippingAddress.country}<br />
                  <i className="bi bi-telephone me-1"></i>{selected.shippingAddress.phone}
                </address>
              </div>
              <div className="col-md-6">
                <div className="small text-uppercase text-muted mb-1">Payment</div>
                <div className="small"><i className="bi bi-cash-coin me-1"></i>Cash on delivery</div>
              </div>
            </div>
            <ul className="list-group mb-3">
              {selected.items.map((i) => (
                <li className="list-group-item d-flex align-items-center gap-3" key={i.product}>
                  <ProductImage className="thumb-sm" src={i.image} alt={i.name} />
                  <div className="flex-grow-1"><div className="fw-semibold">{i.name}</div><small className="text-muted">{i.quantity} × {formatPrice(i.price)}</small></div>
                  <div className="fw-semibold">{formatPrice(i.quantity * i.price)}</div>
                </li>
              ))}
            </ul>
            <div className="ms-auto" style={{ maxWidth: 280 }}>
              <div className="d-flex justify-content-between"><span>Items</span><span>{formatPrice(selected.itemsPrice)}</span></div>
              <div className="d-flex justify-content-between"><span>Shipping</span><span>{formatPrice(selected.shippingPrice)}</span></div>
              <div className="d-flex justify-content-between"><span>Tax</span><span>{formatPrice(selected.taxPrice)}</span></div>
              <hr className="my-2" />
              <div className="d-flex justify-content-between fw-bold"><span>Total</span><span>{formatPrice(selected.total)}</span></div>
            </div>
            {locked(selected) && <div className="alert alert-secondary mt-3 mb-0 py-2 small">{selected.status} orders can no longer be changed.</div>}
          </>
        )}
      </Modal>
    </>
  );
}
