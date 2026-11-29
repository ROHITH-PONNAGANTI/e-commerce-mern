import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import { productService } from '../services/endpoints.js';
import { getErrorMessage } from '../services/api.js';

const LIMIT = 12;

export default function Products() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || 'all';
  const sort = params.get('sort') || 'newest';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const inStock = params.get('stock') === 'in';
  const page = Math.max(parseInt(params.get('page'), 10) || 1, 1);

  const [data, setData] = useState({ products: [], total: 0, pages: 1 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });
  const [searchDraft, setSearchDraft] = useState(search);

  useEffect(() => { productService.categories().then((r) => setCategories(r.categories)).catch(() => {}); }, []);
  useEffect(() => { setSearchDraft(search); setPriceDraft({ min: minPrice, max: maxPrice }); }, [search, minPrice, maxPrice]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    productService
      .list({ search, category, sort, minPrice, maxPrice, stock: inStock ? 'in' : undefined, page, limit: LIMIT })
      .then((r) => active && setData(r))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [search, category, sort, minPrice, maxPrice, inStock, page]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || v === 'all' || (k === 'sort' && v === 'newest') || (k === 'page' && v === 1)) next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const applyFilters = (e) => {
    e.preventDefault();
    update({ search: searchDraft.trim(), minPrice: priceDraft.min, maxPrice: priceDraft.max });
  };

  const hasFilters = search || category !== 'all' || minPrice || maxPrice || inStock;

  const filterPanel = (
    <form onSubmit={applyFilters} className="card filter-card border-0 shadow-sm">
      <div className="card-body">
        <div className="mb-3">
          <label className="form-label fw-semibold" htmlFor="f-search">Search</label>
          <input id="f-search" className="form-control" placeholder="Name, brand, keyword" value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)} />
        </div>
        <div className="mb-3">
          <div className="fw-semibold mb-2">Category</div>
          <div className="list-group">
            <button type="button" className={`list-group-item list-group-item-action ${category === 'all' ? 'active' : ''}`} onClick={() => update({ category: 'all' })}>All categories</button>
            {categories.map((c) => (
              <button type="button" key={c} className={`list-group-item list-group-item-action ${category === c ? 'active' : ''}`} onClick={() => update({ category: c })}>{c}</button>
            ))}
          </div>
        </div>
        <div className="mb-3">
          <div className="fw-semibold mb-2">Price range</div>
          <div className="input-group">
            <input type="number" min="0" className="form-control" placeholder="Min" aria-label="Minimum price" value={priceDraft.min} onChange={(e) => setPriceDraft({ ...priceDraft, min: e.target.value })} />
            <span className="input-group-text">–</span>
            <input type="number" min="0" className="form-control" placeholder="Max" aria-label="Maximum price" value={priceDraft.max} onChange={(e) => setPriceDraft({ ...priceDraft, max: e.target.value })} />
          </div>
        </div>
        <div className="form-check form-switch mb-3">
          <input className="form-check-input" type="checkbox" role="switch" id="f-stock" checked={inStock} onChange={(e) => update({ stock: e.target.checked ? 'in' : '' })} />
          <label className="form-check-label" htmlFor="f-stock">In stock only</label>
        </div>
        <div className="d-grid gap-2">
          <button className="btn btn-primary" type="submit"><i className="bi bi-funnel me-2"></i>Apply filters</button>
          {hasFilters && <button type="button" className="btn btn-outline-secondary" onClick={() => setParams({})}>Clear all</button>}
        </div>
      </div>
    </form>
  );

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h2 mb-0">{search ? `Results for “${search}”` : category !== 'all' ? category : 'All products'}</h1>
          <small className="text-muted">{loading ? 'Loading...' : `${data.total} product${data.total === 1 ? '' : 's'} found`}</small>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <button className="btn btn-outline-primary d-lg-none" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <i className="bi bi-sliders me-1"></i>Filters
          </button>
          <select className="form-select" style={{ width: 'auto' }} value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort products">
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      <div className="row g-4">
        <aside className={`col-lg-3 ${showFilters ? '' : 'd-none'} d-lg-block`}>{filterPanel}</aside>
        <div className="col-lg-9">
          {error && <div className="alert alert-danger">{error}</div>}
          {loading ? (
            <Loader text="Loading products..." />
          ) : data.products.length === 0 ? (
            <EmptyState icon="bi-search" title="No products found" text="Try a different search or clear the filters.">
              <button className="btn btn-primary" onClick={() => setParams({})}>Clear filters</button>
            </EmptyState>
          ) : (
            <>
              <div className="row g-3 g-md-4">
                {data.products.map((p) => (
                  <div className="col-6 col-md-4" key={p._id}><ProductCard product={p} /></div>
                ))}
              </div>
              <Pagination page={data.page || page} pages={data.pages} onChange={(n) => { update({ page: n }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
