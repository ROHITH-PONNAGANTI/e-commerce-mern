import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { configService, productService } from '../services/endpoints.js';

const CartContext = createContext(null);

const DEFAULT_CONFIG = { taxRate: 0.08, shippingFlat: 10, freeShippingThreshold: 100 };
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const readCart = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('cart'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Keep only the product fields the cart needs.
const slim = (p) => ({ _id: p._id, name: p.name, price: p.price, image: p.image, stock: p.stock, category: p.category });

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    configService.get().then(setConfig).catch(() => {});
  }, []);

  // Add a product, respecting available stock. Returns { ok, message } synchronously.
  const addItem = useCallback((product, quantity = 1) => {
    if (product.stock <= 0) return { ok: false, message: 'This product is out of stock.' };
    const prev = itemsRef.current;
    const existing = prev.find((i) => i.product._id === product._id);
    const current = existing ? existing.quantity : 0;
    const wanted = current + quantity;
    const final = Math.min(wanted, product.stock);
    if (final === current) {
      return { ok: false, message: `You already have the maximum available (${product.stock}) in your cart.` };
    }
    const next = existing
      ? prev.map((i) => (i.product._id === product._id ? { product: slim(product), quantity: final } : i))
      : [...prev, { product: slim(product), quantity: final }];
    itemsRef.current = next;
    setItems(next);
    return wanted > product.stock
      ? { ok: true, message: `Only ${product.stock} available - cart updated to the maximum.` }
      : { ok: true, message: `${product.name} added to cart.` };
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    setItems((prev) =>
      prev.map((i) => (i.product._id === id ? { ...i, quantity: Math.max(1, Math.min(quantity, i.product.stock)) } : i))
    );
  }, []);

  const removeItem = useCallback((id) => setItems((prev) => prev.filter((i) => i.product._id !== id)), []);
  const clearCart = useCallback(() => setItems([]), []);

  // Refresh prices/stock from the server; drop deleted or sold-out products. Returns a list of notices.
  const syncCart = useCallback(async () => {
    if (!items.length) return [];
    const notices = [];
    try {
      const { products } = await productService.list({ ids: items.map((i) => i.product._id).join(','), limit: 100 });
      const fresh = new Map(products.map((p) => [p._id, p]));
      const next = [];
      items.forEach((i) => {
        const p = fresh.get(i.product._id);
        if (!p) return notices.push(`"${i.product.name}" is no longer available and was removed.`);
        if (p.stock <= 0) return notices.push(`"${p.name}" is out of stock and was removed.`);
        let qty = i.quantity;
        if (qty > p.stock) {
          qty = p.stock;
          notices.push(`Only ${p.stock} of "${p.name}" left - quantity adjusted.`);
        }
        if (p.price !== i.product.price) notices.push(`The price of "${p.name}" has changed.`);
        next.push({ product: slim(p), quantity: qty });
      });
      setItems(next);
    } catch {
      /* offline: keep local cart */
    }
    return notices;
  }, [items]);

  const totals = useMemo(() => {
    const itemsPrice = round2(items.reduce((s, i) => s + i.product.price * i.quantity, 0));
    const shippingPrice = itemsPrice === 0 || itemsPrice >= config.freeShippingThreshold ? 0 : config.shippingFlat;
    const taxPrice = round2(itemsPrice * config.taxRate);
    return { itemsPrice, shippingPrice, taxPrice, total: round2(itemsPrice + shippingPrice + taxPrice) };
  }, [items, config]);

  const count = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);

  const value = useMemo(
    () => ({ items, count, config, ...totals, addItem, updateQuantity, removeItem, clearCart, syncCart }),
    [items, count, config, totals, addItem, updateQuantity, removeItem, clearCart, syncCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
