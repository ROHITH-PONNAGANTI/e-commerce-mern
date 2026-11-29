import api from './api.js';

const data = (p) => p.then((r) => r.data);

export const authService = {
  register: (payload) => data(api.post('/auth/register', payload)),
  login: (payload) => data(api.post('/auth/login', payload)),
  me: () => data(api.get('/auth/me')),
};

export const productService = {
  list: (params) => data(api.get('/products', { params })),
  categories: () => data(api.get('/products/categories')),
  get: (id) => data(api.get(`/products/${id}`)),
  create: (payload) => data(api.post('/products', payload)),
  update: (id, payload) => data(api.put(`/products/${id}`, payload)),
  updateStock: (id, stock) => data(api.patch(`/products/${id}/stock`, { stock })),
  remove: (id) => data(api.delete(`/products/${id}`)),
  uploadImage: (file) => {
    const form = new FormData();
    form.append('image', file);
    return data(api.post('/products/upload', form));
  },
};

export const orderService = {
  create: (payload) => data(api.post('/orders', payload)),
  mine: () => data(api.get('/orders/my')),
  get: (id) => data(api.get(`/orders/${id}`)),
  cancel: (id) => data(api.put(`/orders/${id}/cancel`)),
  all: (params) => data(api.get('/orders', { params })),
  updateStatus: (id, status) => data(api.put(`/orders/${id}/status`, { status })),
};

export const adminService = {
  stats: () => data(api.get('/admin/stats')),
};

export const configService = {
  get: () => data(api.get('/config')),
};
