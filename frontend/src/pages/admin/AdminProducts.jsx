import { useCallback, useEffect, useRef, useState } from 'react';
import Loader from '../../components/Loader.jsx';
import Modal from '../../components/Modal.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import Pagination from '../../components/Pagination.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { productService } from '../../services/endpoints.js';
import { getErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPrice, imageUrl } from '../../utils.js';

const EMPTY = { name: '', description: '', category: '', brand: '', price: '', stock: '', image: '', featured: false };

export default function AdminProducts() {
  const toast = useToast();
  const fileRef = useRef(null);
  const [data, setData] = useState({ products: [], page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, cats] = await Promise.all([productService.list({ page, limit: 10, search: query }), productService.categories()]);
      setData(list);
      setCategories(cats.categories);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, query, toast]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setErrors({}); setEditing('new'); };
  const openEdit = (p) => {
    setForm({ name: p.name, description: p.description, category: p.category, brand: p.brand || '', price: String(p.price), stock: String(p.stock), image: p.image || '', featured: Boolean(p.featured) });
    setErrors({});
    setEditing(p);
  };
  const closeForm = useCallback(() => { if (!saving) setEditing(null); }, [saving]);

  const change = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file.');
    if (file.size > 3 * 1024 * 1024) return toast.error('Image must be 3 MB or smaller.');
    setUploading(true);
    try {
      const { url } = await productService.uploadImage(file);
      setForm((f) => ({ ...f, image: url }));
      toast.success('Image uploaded.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!form.description.trim()) e.description = 'Description is required.';
    if (!form.category.trim()) e.category = 'Category is required.';
    if (form.price === '' || Number.isNaN(Number(form.price)) || Number(form.price) < 0) e.price = 'Enter a valid price (0 or more).';
    if (form.stock === '' || !/^\d+$/.test(form.stock)) e.stock = 'Enter a whole number (0 or more).';
    return e;
  };

  const save = async (ev) => {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    const payload = { ...form, name: form.name.trim(), description: form.description.trim(), category: form.category.trim(), brand: form.brand.trim(), price: Number(form.price), stock: Number(form.stock) };
    try {
      if (editing === 'new') await productService.create(payload);
      else await productService.update(editing._id, payload);
      toast.success(editing === 'new' ? 'Product created.' : 'Product updated.');
      setSaving(false);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await productService.remove(toDelete._id);
      toast.success('Product deleted.');
      setToDelete(null);
      if (data.products.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const isNew = editing === 'new';

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Products <small className="text-muted fs-6">({data.total})</small></h1>
        <button className="btn btn-primary" onClick={openNew}><i className="bi bi-plus-lg me-1"></i>Add product</button>
      </div>

      <form className="input-group mb-3" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); }}>
        <input className="form-control" placeholder="Search by name, brand or category" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <button className="btn btn-outline-primary" type="submit"><i className="bi bi-search"></i></button>
        {query && <button className="btn btn-outline-secondary" type="button" onClick={() => { setSearch(''); setQuery(''); setPage(1); }}>Clear</button>}
      </form>

      <div className="card stat-card">
        {loading ? <Loader /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light"><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {data.products.length === 0 && <tr><td colSpan="5" className="text-center text-muted py-4">No products found.</td></tr>}
                {data.products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <ProductImage className="thumb-sm" src={p.image} alt={p.name} />
                        <div style={{ minWidth: 160 }}>
                          <div className="fw-semibold">{p.name}{p.featured && <i className="bi bi-star-fill text-warning ms-2" title="Featured"></i>}</div>
                          <small className="text-muted">{p.brand}</small>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>{formatPrice(p.price)}</td>
                    <td><span className={`badge ${p.stock === 0 ? 'text-bg-danger' : p.stock <= 5 ? 'text-bg-warning' : 'text-bg-success'}`}>{p.stock}</span></td>
                    <td className="text-end text-nowrap">
                      <button className="btn btn-sm btn-outline-primary me-2" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><i className="bi bi-pencil-square"></i></button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`}><i className="bi bi-trash"></i></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />

      <Modal
        show={Boolean(editing)}
        title={isNew ? 'Add product' : 'Edit product'}
        onClose={closeForm}
        size="modal-lg"
        footer={
          <>
            <button className="btn btn-light" onClick={closeForm} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" type="submit" form="product-form" disabled={saving || uploading}>
              {saving && <span className="spinner-border spinner-border-sm me-2"></span>}{isNew ? 'Create product' : 'Save changes'}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={save} noValidate>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label" htmlFor="p-name">Name</label>
              <input id="p-name" name="name" className={`form-control ${errors.name ? 'is-invalid' : ''}`} value={form.name} onChange={change} />
              {errors.name && <div className="invalid-feedback">{errors.name}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="p-brand">Brand</label>
              <input id="p-brand" name="brand" className="form-control" value={form.brand} onChange={change} />
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="p-desc">Description</label>
              <textarea id="p-desc" name="description" rows="3" className={`form-control ${errors.description ? 'is-invalid' : ''}`} value={form.description} onChange={change}></textarea>
              {errors.description && <div className="invalid-feedback">{errors.description}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="p-cat">Category</label>
              <input id="p-cat" name="category" list="category-options" className={`form-control ${errors.category ? 'is-invalid' : ''}`} value={form.category} onChange={change} placeholder="Pick or type a new one" />
              <datalist id="category-options">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              {errors.category && <div className="invalid-feedback">{errors.category}</div>}
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label" htmlFor="p-price">Price</label>
              <input id="p-price" name="price" type="number" min="0" step="0.01" className={`form-control ${errors.price ? 'is-invalid' : ''}`} value={form.price} onChange={change} />
              {errors.price && <div className="invalid-feedback">{errors.price}</div>}
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label" htmlFor="p-stock">Stock</label>
              <input id="p-stock" name="stock" type="number" min="0" step="1" className={`form-control ${errors.stock ? 'is-invalid' : ''}`} value={form.stock} onChange={change} />
              {errors.stock && <div className="invalid-feedback">{errors.stock}</div>}
            </div>
            <div className="col-12">
              <label className="form-label d-block">Product image</label>
              <div className="d-flex flex-wrap gap-3 align-items-start">
                <img className="img-preview" src={imageUrl(form.image)} alt="Preview" onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }} />
                <div className="flex-grow-1" style={{ minWidth: 220 }}>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="d-none" onChange={onFile} />
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                      {uploading ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="bi bi-upload me-2"></i>}Upload image
                    </button>
                    {form.image && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm({ ...form, image: '' })}>Remove</button>}
                  </div>
                  <input name="image" className="form-control form-control-sm" placeholder="…or paste an image URL (https://...)" value={form.image} onChange={change} />
                  <div className="form-text">JPG, PNG, WEBP or GIF up to 3 MB.</div>
                </div>
              </div>
            </div>
            <div className="col-12">
              <div className="form-check form-switch">
                <input className="form-check-input" type="checkbox" role="switch" id="p-featured" name="featured" checked={form.featured} onChange={change} />
                <label className="form-check-label" htmlFor="p-featured">Featured on the home page</label>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal show={Boolean(toDelete)} title="Delete product" message={`Delete “${toDelete?.name}”? Existing orders keep their own copy of the item details.`} confirmText="Delete" busy={deleting} onConfirm={remove} onClose={() => setToDelete(null)} />
    </>
  );
}
