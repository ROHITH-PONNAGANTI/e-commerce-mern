import { useCallback, useEffect, useState } from 'react';
import Loader from '../../components/Loader.jsx';
import Pagination from '../../components/Pagination.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { productService } from '../../services/endpoints.js';
import { getErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useCart } from '../../context/CartContext.jsx';

const FILTERS = [['', 'All'], ['low', 'Low stock'], ['out', 'Out of stock'], ['in', 'In stock']];

export default function AdminInventory() {
  const toast = useToast();
  const { config } = useCart();
  const [data, setData] = useState({ products: [], page: 1, pages: 1, total: 0 });
  const [counts, setCounts] = useState({ all: 0, low: 0, out: 0 });
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState({}); // id -> string
  const [saving, setSaving] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, all, low, out] = await Promise.all([
        productService.list({ page, limit: 10, stock: filter || undefined, sort: 'stock_asc' }),
        productService.list({ limit: 1 }),
        productService.list({ limit: 1, stock: 'low' }),
        productService.list({ limit: 1, stock: 'out' }),
      ]);
      setData(list);
      setCounts({ all: all.total, low: low.total, out: out.total });
      setDrafts({});
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, filter, toast]);

  useEffect(() => { load(); }, [load]);

  const value = (p) => (drafts[p._id] !== undefined ? drafts[p._id] : String(p.stock));
  const dirty = (p) => drafts[p._id] !== undefined && drafts[p._id] !== String(p.stock);

  const setDraft = (p, v) => setDrafts((d) => ({ ...d, [p._id]: v }));
  const bump = (p, delta) => setDraft(p, String(Math.max(0, (parseInt(value(p), 10) || 0) + delta)));

  const save = async (p) => {
    const v = value(p);
    if (!/^\d+$/.test(v)) return toast.error('Stock must be a whole number of 0 or more.');
    setSaving(p._id);
    try {
      const { product } = await productService.updateStock(p._id, Number(v));
      toast.success(`Stock for “${product.name}” set to ${product.stock}.`);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  const statusBadge = (s) =>
    s === 0 ? <span className="badge text-bg-danger">Out of stock</span>
      : s <= config.lowStockThreshold ? <span className="badge text-bg-warning">Low stock</span>
        : <span className="badge text-bg-success">In stock</span>;

  return (
    <>
      <h1 className="h3 mb-3">Inventory</h1>
      <div className="row g-3 mb-3">
        {[['Total products', counts.all, 'primary', 'bi-box-seam'], ['Low stock', counts.low, 'warning', 'bi-exclamation-triangle'], ['Out of stock', counts.out, 'danger', 'bi-x-octagon']].map(([label, n, color, icon]) => (
          <div className="col-4" key={label}>
            <div className="card stat-card"><div className="card-body d-flex align-items-center gap-3 p-3">
              <div className={`stat-icon bg-${color}-subtle text-${color}-emphasis d-none d-sm-grid`}><i className={`bi ${icon}`}></i></div>
              <div><div className="text-muted small">{label}</div><div className="fs-4 fw-bold">{n}</div></div>
            </div></div>
          </div>
        ))}
      </div>

      <div className="btn-group mb-3 flex-wrap" role="group" aria-label="Stock filter">
        {FILTERS.map(([k, label]) => (
          <button key={label} type="button" className={`btn btn-sm ${filter === k ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => { setFilter(k); setPage(1); }}>{label}</button>
        ))}
      </div>

      <div className="card stat-card">
        {loading ? <Loader /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light"><tr><th>Product</th><th>Category</th><th>Status</th><th>Stock</th><th className="text-end">Save</th></tr></thead>
              <tbody>
                {data.products.length === 0 && <tr><td colSpan="5" className="text-center text-muted py-4">No products match this filter.</td></tr>}
                {data.products.map((p) => (
                  <tr key={p._id}>
                    <td><div className="d-flex align-items-center gap-3"><ProductImage className="thumb-sm" src={p.image} alt={p.name} /><span className="fw-semibold" style={{ minWidth: 150 }}>{p.name}</span></div></td>
                    <td>{p.category}</td>
                    <td>{statusBadge(p.stock)}</td>
                    <td>
                      <div className="input-group input-group-sm stock-input" style={{ width: 140 }}>
                        <button className="btn btn-outline-secondary" onClick={() => bump(p, -1)} aria-label="Decrease stock"><i className="bi bi-dash"></i></button>
                        <input className="form-control text-center" inputMode="numeric" value={value(p)} onChange={(e) => setDraft(p, e.target.value)} aria-label={`Stock for ${p.name}`} />
                        <button className="btn btn-outline-secondary" onClick={() => bump(p, 1)} aria-label="Increase stock"><i className="bi bi-plus"></i></button>
                      </div>
                    </td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-primary" disabled={!dirty(p) || saving === p._id} onClick={() => save(p)}>
                        {saving === p._id ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-check2 me-1"></i>Save</>}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />
    </>
  );
}
