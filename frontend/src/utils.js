const currency = import.meta.env.VITE_CURRENCY || 'USD';
const locale = import.meta.env.VITE_LOCALE || 'en-US';
const money = new Intl.NumberFormat(locale, { style: 'currency', currency });

export const formatPrice = (n) => money.format(Number(n) || 0);

export const formatDate = (d, withTime = false) =>
  new Date(d).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });

// Uploaded images are served by the API as /uploads/..., remote images are used as-is.
export const imageUrl = (path) => {
  if (!path) return '/placeholder.svg';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${import.meta.env.VITE_SERVER_URL || ''}${path}`;
};

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export const STATUS_COLOR = {
  Pending: 'warning',
  Processing: 'info',
  Shipped: 'primary',
  Delivered: 'success',
  Cancelled: 'danger',
};

export const shortId = (id) => String(id).slice(-8).toUpperCase();
