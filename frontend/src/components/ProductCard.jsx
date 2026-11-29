import { Link } from 'react-router-dom';
import ProductImage from './ProductImage.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from '../utils.js';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const toast = useToast();
  const soldOut = product.stock <= 0;
  const low = !soldOut && product.stock <= 5;

  const handleAdd = () => {
    const res = addItem(product, 1);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  return (
    <div className="card product-card h-100">
      <Link to={`/products/${product._id}`} className="product-img-wrap d-block">
        <ProductImage src={product.image} alt={product.name} />
        {soldOut && <span className="badge text-bg-dark stock-badge">Sold out</span>}
        {low && <span className="badge text-bg-warning stock-badge">Only {product.stock} left</span>}
      </Link>
      <div className="card-body d-flex flex-column">
        <small className="text-muted text-uppercase" style={{ letterSpacing: '.05em' }}>{product.category}</small>
        <h3 className="product-title mt-1 mb-2"><Link to={`/products/${product._id}`}>{product.name}</Link></h3>
        <div className="mt-auto d-flex align-items-center justify-content-between gap-2">
          <span className="price fs-5">{formatPrice(product.price)}</span>
          <button className="btn btn-primary btn-sm" onClick={handleAdd} disabled={soldOut} aria-label={`Add ${product.name} to cart`}>
            <i className="bi bi-cart-plus me-1"></i>Add
          </button>
        </div>
      </div>
    </div>
  );
}
