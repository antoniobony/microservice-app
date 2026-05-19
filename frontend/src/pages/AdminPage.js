import React, { useState, useEffect, useCallback } from 'react';
import { productsAPI, authAPI } from '../services/api';

function ProductForm({ product, categories, onSave, onClose }) {
  const [form, setForm] = useState(product || { name: '', description: '', price: '', stock: 0, category_id: '', image_url: '', sku: '', status: 'active' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (product) {
        await productsAPI.update(product.id, form);
      } else {
        await productsAPI.create(form);
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{product ? 'Edit Product' : 'Add Product'}</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-error">⚠️ {error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Price *</label>
                <input className="form-input" type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Stock</label>
                <input className="form-input" type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">Uncategorized</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="discontinued">Discontinued</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">SKU</label>
              <input className="form-input" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="PROD-001" />
            </div>
            <div className="form-group">
              <label className="form-label">Image URL</label>
              <input className="form-input" value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : product ? 'Save Changes' : 'Create Product'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editProduct, setEditProduct] = useState(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productsAPI.list({ page, limit: 10 });
      setProducts(res.data.data);
      setPagination(res.data.pagination);
    } catch { }
    setLoading(false);
  }, [page]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authAPI.listUsers(page);
      setUsers(res.data.data);
      setPagination(res.data.pagination);
    } catch { }
    setLoading(false);
  }, [page]);

  useEffect(() => {
    productsAPI.categories().then(r => setCategories(r.data.data)).catch(() => { });
  }, []);

  useEffect(() => {
    setPage(1);
  }, [tab]);

  useEffect(() => {
    if (tab === 'products') fetchProducts();
    else fetchUsers();
  }, [tab, fetchProducts, fetchUsers]);

  const handleDelete = async (id) => {
    if (!window.confirm('Discontinue this product?')) return;
    try {
      await productsAPI.delete(id);
      fetchProducts();
    } catch { }
  };

  const tabStyle = (t) => ({
    padding: '10px 20px',
    cursor: 'pointer',
    borderBottom: `2px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
    color: tab === t ? 'var(--accent)' : 'var(--muted)',
    fontWeight: tab === t ? 600 : 400,
    background: 'none',
    border: 'none',
    fontFamily: 'var(--font-body)',
    fontSize: '0.9rem',
  });

  return (
    <div className="container" style={{ padding: '40px 24px' }}>
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">Manage products and users</p>
        </div>
        {tab === 'products' && (
          <button className="btn btn-primary" onClick={() => setShowAddProduct(true)}>+ Add Product</button>
        )}
      </div>

      <div style={{ borderBottom: '1px solid var(--border)', marginBottom: 24, display: 'flex' }}>
        <button style={tabStyle('products')} onClick={() => setTab('products')}>Products ({pagination.total || 0})</button>
        <button style={tabStyle('users')} onClick={() => setTab('users')}>Users</button>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : tab === 'products' ? (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.name}</div>
                      <div className="text-muted">{p.sku}</div>
                    </td>
                    <td>{p.category_name || '—'}</td>
                    <td><strong>${parseFloat(p.price).toFixed(2)}</strong></td>
                    <td>{p.stock}</td>
                    <td>
                      <span className={`badge ${p.status === 'active' ? 'badge-green' : 'badge-gray'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditProduct(p)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === 'admin' ? 'badge-purple' : 'badge-gray'}`}>{u.role}</span></td>
                    <td className="text-muted">{new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="pagination">
          <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
          {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(p => (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button className="page-btn" onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}>›</button>
        </div>
      )}

      {(showAddProduct || editProduct) && (
        <ProductForm
          product={editProduct}
          categories={categories}
          onSave={() => { setShowAddProduct(false); setEditProduct(null); fetchProducts(); }}
          onClose={() => { setShowAddProduct(false); setEditProduct(null); }}
        />
      )}
    </div>
  );
}
