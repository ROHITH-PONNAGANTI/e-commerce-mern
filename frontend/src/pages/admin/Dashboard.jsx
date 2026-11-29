import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { adminService } from '../../services/endpoints.js';
import { getErrorMessage } from '../../services/api.js';
import { ORDER_STATUSES, STATUS_COLOR, formatDate, formatPrice, shortId } from '../../utils.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService.stats().then(setStats).catch((e) => setError(getErrorMessage(e)));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!stats) return <Loader text="Loading dashboard..." />;

  const cards = [
    ['Revenue', formatPrice(stats.revenue), 'bi-currency-dollar', 'success', 'Excludes cancelled orders'],
    ['Orders', stats.totalOrders, 'bi-receipt', 'primary', `${stats.ordersByStatus.Pending} pending`],
    ['Products', stats.totalProducts, 'bi-box-seam', 'info', `${stats.outOfStock} out of stock`],
    ['Customers', stats.totalCustomers, 'bi-people', 'warning', 'Registered accounts'],
  ];
  const maxRevenue = Math.max(...stats.salesLast7Days.map((d) => d.revenue), 1);
  const totalOrders = Math.max(stats.totalOrders, 1);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Dashboard</h1>
        <Link to="/admin/products" className="btn btn-primary btn-sm"><i className="bi bi-plus-lg me-1"></i>Add product</Link>
      </div>

      <div className="row g-3 mb-4">
        {cards.map(([label, value, icon, color, hint]) => (
          <div className="col-6 col-xl-3" key={label}>
            <div className="card stat-card h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <div className={`stat-icon bg-${color}-subtle text-${color}-emphasis`}><i className={`bi ${icon}`}></i></div>
                <div className="overflow-hidden">
                  <div className="text-muted small">{label}</div>
                  <div className="fs-4 fw-bold text-truncate">{value}</div>
                  <div className="small text-muted d-none d-sm-block">{hint}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="card stat-card h-100">
            <div className="card-body">
              <h2 className="h6 mb-3">Revenue - last 7 days</h2>
              <div className="bar-chart">
                {stats.salesLast7Days.map((d) => (
                  <div className="bar-col" key={d.date} title={`${d.date}: ${formatPrice(d.revenue)} (${d.orders} orders)`}>
                    <small className="text-muted mb-1" style={{ fontSize: '.68rem' }}>{d.revenue > 0 ? formatPrice(d.revenue).replace(/\.00$/, '') : ''}</small>
                    <div className="bar" style={{ height: `${Math.max((d.revenue / maxRevenue) * 100 * 0.78, 2)}%`, opacity: d.revenue ? 1 : 0.25 }}></div>
                    <small className="mt-2 text-muted">{new Date(`${d.date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' })}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card stat-card h-100">
            <div className="card-body">
              <h2 className="h6 mb-3">Orders by status</h2>
              {ORDER_STATUSES.map((s) => (
                <div className="mb-3" key={s}>
                  <div className="d-flex justify-content-between small mb-1"><span>{s}</span><span className="fw-semibold">{stats.ordersByStatus[s]}</span></div>
                  <div className="progress" style={{ height: 8 }}>
                    <div className={`progress-bar bg-${STATUS_COLOR[s]}`} style={{ width: `${(stats.ordersByStatus[s] / totalOrders) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-xl-7">
          <div className="card stat-card h-100">
            <div className="card-header bg-white d-flex justify-content-between align-items-center"><span className="fw-semibold">Recent orders</span><Link to="/admin/orders" className="small">View all</Link></div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light"><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {stats.recentOrders.length === 0 && <tr><td colSpan="5" className="text-center text-muted py-4">No orders yet.</td></tr>}
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td className="fw-semibold">#{shortId(o._id)}</td>
                      <td>{o.user?.name || 'Deleted user'}</td>
                      <td className="text-nowrap">{formatDate(o.createdAt)}</td>
                      <td>{formatPrice(o.total)}</td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="col-xl-5">
          <div className="card stat-card h-100">
            <div className="card-header bg-white d-flex justify-content-between align-items-center"><span className="fw-semibold">Low stock alerts</span><Link to="/admin/inventory" className="small">Manage</Link></div>
            <ul className="list-group list-group-flush">
              {stats.lowStock.length === 0 && <li className="list-group-item text-muted text-center py-4">All products are well stocked.</li>}
              {stats.lowStock.map((p) => (
                <li className="list-group-item d-flex align-items-center gap-3" key={p._id}>
                  <ProductImage className="thumb-sm" src={p.image} alt={p.name} />
                  <div className="flex-grow-1 text-truncate">{p.name}</div>
                  <span className={`badge ${p.stock === 0 ? 'text-bg-danger' : 'text-bg-warning'}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
