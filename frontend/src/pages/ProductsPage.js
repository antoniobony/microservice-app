import React, { useState, useEffect, useCallback } from 'react';
import { productsAPI } from '../services/api';

function StockBadge({ stock }) {
  if (stock === 0) return <span className="stock-badge out">Out of stock</span>;
  if (stock < 10) return <span className="stock-badge low">Low: {stock}</span>;
  return <span className="stock-badge in">In stock</span>;
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('created_at');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [selected, setSelected] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await productsAPI.list({ search, category, sort, page, limit: 12 });
      setProducts(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError('Failed to load products. Is the API Gateway running?');
    } finally {
      setLoading(false);
    }
  }, [search, category, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    productsAPI.categories()
      .then(res => setCategories(res.data.data))
      .catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1 className="hero-title">Discover Products</h1>
          <p className="hero-subtitle">Browse our curated catalog of {pagination.total || 0} products across multiple categories.</p>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 60 }}>
        <div className="filter-bar">
          <input
            className="search-input"
            placeholder="Search products..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
          <select className="form-select" style={{ width: 'auto' }} value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.slug}>{c.name} ({c.product_count})</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={sort} onChange={e => setSort(e.target.value)}>
            <option value="created_at">Newest</option>
            <option value="price">Price: Low to High</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        {loading ? (
          <div className="spinner" />
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <div className="empty-title">No products found</div>
            <p>Try adjusting your search or filter criteria.</p>
          </div>
        ) : (
          <div className="product-grid">
            {products.map(product => (
              <div key={product.id} className="product-card" onClick={() => setSelected(product)}>
                <img
                  src={product.image_url || `https://picsum.photos/seed/${product.id}/400/300`}
                  alt={product.name}
                  onError={e => { e.target.src = `https://picsum.photos/seed/${product.id + 100}/400/300`; }}
                />
                <div className="product-card-body">
                  <div className="product-card-category">{product.category_name || 'Uncategorized'}</div>
                  <div className="product-card-name truncate">{product.name}</div>
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
                    {product.description?.substring(0, 60)}...
                  </div>
                  <div className="product-card-footer">
                    <span className="price">${parseFloat(product.price).toFixed(2)}</span>
                    <StockBadge stock={product.stock} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="pagination">
            <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => i + 1).map(p => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}>›</button>
          </div>
        )}
      </div>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{selected.name}</span>
              <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <img src={selected.image_url} alt={selected.name} style={{ width: '100%', height: 240, objectFit: 'cover' }} />
            <div className="modal-body">
              <div className="product-card-category">{selected.category_name}</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 12 }}>{selected.name}</h2>
              <p className="text-muted" style={{ marginBottom: 16 }}>{selected.description}</p>
              <div className="flex items-center justify-between">
                <span className="price" style={{ fontSize: '1.5rem' }}>${parseFloat(selected.price).toFixed(2)}</span>
                <StockBadge stock={selected.stock} />
              </div>
              {selected.sku && <p className="text-muted mt-2">SKU: {selected.sku}</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
