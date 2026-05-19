import React, { useState, useEffect } from 'react';
import { healthAPI } from '../services/api';

const ServiceCard = ({ name, url, port, db, status, timestamp }) => (
  <div className="card">
    <div className="card-body">
      <div className="flex items-center justify-between mb-4">
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>{name}</div>
        <div className="service-pill">
          <div className={`service-dot ${status}`} />
          {status === 'checking' ? 'Checking...' : status}
        </div>
      </div>
      <table>
        <tbody>
          <tr><td style={{ paddingLeft: 0, color: 'var(--muted)', width: 100, borderBottom: '1px solid var(--border)' }}>Port</td><td style={{ borderBottom: '1px solid var(--border)' }}><code>{port}</code></td></tr>
          <tr><td style={{ paddingLeft: 0, color: 'var(--muted)', borderBottom: '1px solid var(--border)' }}>Database</td><td style={{ borderBottom: '1px solid var(--border)' }}>{db}</td></tr>
          <tr><td style={{ paddingLeft: 0, color: 'var(--muted)' }}>URL</td><td className="truncate text-sm" style={{ maxWidth: 200 }}>{url}</td></tr>
        </tbody>
      </table>
      {timestamp && <div className="text-muted mt-2" style={{ fontSize: '0.75rem' }}>Last checked: {new Date(timestamp).toLocaleTimeString()}</div>}
    </div>
  </div>
);

export default function StatusPage() {
  const [services, setServices] = useState({
    gateway: { name: 'API Gateway', port: 3000, db: 'None (proxy)', url: 'http://localhost:3000', status: 'checking' },
    users: { name: 'User Service', port: 3001, db: 'PostgreSQL', url: 'http://localhost:3001', status: 'checking' },
    products: { name: 'Product Service', port: 3002, db: 'MySQL', url: 'http://localhost:3002', status: 'checking' },
  });

  const checkAll = async () => {
    setServices(s => ({
      gateway: { ...s.gateway, status: 'checking' },
      users: { ...s.users, status: 'checking' },
      products: { ...s.products, status: 'checking' },
    }));

    const checks = [
      { key: 'gateway', fn: healthAPI.gateway },
      { key: 'users', fn: healthAPI.users },
      { key: 'products', fn: healthAPI.products },
    ];

    for (const { key, fn } of checks) {
      try {
        const res = await fn();
        setServices(s => ({ ...s, [key]: { ...s[key], status: res.data.status || 'healthy', timestamp: new Date() } }));
      } catch(err) {
        console.log(err)
        setServices(s => ({ ...s, [key]: { ...s[key], status: 'unhealthy', timestamp: new Date() } }));
      }
    }
  };

  useEffect(() => {
    checkAll();
    const interval = setInterval(checkAll, 30000);
    return () => clearInterval(interval);
  }, []);

  const healthyCount = Object.values(services).filter(s => s.status === 'healthy').length;

  return (
    <div className="container" style={{ padding: '40px 24px' }}>
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Service Status</h1>
          <p className="page-subtitle">Real-time health of all microservices</p>
        </div>
        <button className="btn btn-ghost" onClick={checkAll}>↻ Refresh</button>
      </div>

      <div className="alert alert-info mb-4">
        <strong>{healthyCount}/3 services healthy</strong> — Auto-refreshes every 30 seconds
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20, marginBottom: 40 }}>
        {Object.values(services).map(service => (
          <ServiceCard key={service.name} {...service} />
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Architecture Overview</span>
        </div>
        <div className="card-body">
          <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', lineHeight: 1.8, color: 'var(--ink-2)', background: 'var(--surface)', borderRadius: 8, padding: 20 }}>
            <div style={{ color: 'var(--accent)', fontWeight: 700 }}>┌─ React Frontend (Port 8080)</div>
            <div>│   └─ axios → http://localhost:3000</div>
            <div style={{ color: 'var(--accent)', fontWeight: 700 }}>│</div>
            <div style={{ color: 'var(--accent)', fontWeight: 700 }}>├─ API Gateway (Port 3000)</div>
            <div>│   ├─ Rate limiting (200 req/15min)</div>
            <div>│   ├─ JWT authentication middleware</div>
            <div>│   ├─ /api/users/* → User Service</div>
            <div>│   └─ /api/products/* → Product Service</div>
            <div style={{ color: 'var(--accent)', fontWeight: 700 }}>│</div>
            <div style={{ color: '#10b981', fontWeight: 700 }}>├─ User Service (Port 3001)</div>
            <div>│   ├─ Register / Login / Profile</div>
            <div>│   └─ PostgreSQL Database (Port 5432)</div>
            <div style={{ color: 'var(--accent)', fontWeight: 700 }}>│</div>
            <div style={{ color: '#f59e0b', fontWeight: 700 }}>└─ Product Service (Port 3002)</div>
            <div>    ├─ Products / Categories / Inventory</div>
            <div>    └─ MySQL Database (Port 3306)</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>API Reference</span>
        </div>
        <div className="card-body table-wrap">
          <table>
            <thead>
              <tr>
                <th>Method</th>
                <th>Endpoint</th>
                <th>Auth</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['POST', '/api/users/register', 'Public', 'Register new user'],
                ['POST', '/api/users/login', 'Public', 'Login & get JWT token'],
                ['GET', '/api/users/profile', 'JWT', 'Get own profile'],
                ['PUT', '/api/users/profile', 'JWT', 'Update own profile'],
                ['GET', '/api/users', 'Admin', 'List all users'],
                ['GET', '/api/products', 'Public', 'List products (filterable)'],
                ['GET', '/api/products/:id', 'Public', 'Get single product'],
                ['POST', '/api/products', 'Admin', 'Create product'],
                ['PUT', '/api/products/:id', 'Admin', 'Update product'],
                ['DELETE', '/api/products/:id', 'Admin', 'Discontinue product'],
                ['GET', '/api/products/meta/categories', 'Public', 'List categories'],
                ['PATCH', '/api/products/:id/stock', 'JWT', 'Update product stock'],
              ].map(([method, path, auth, desc]) => (
                <tr key={path + method}>
                  <td><code style={{ background: method === 'GET' ? '#dcfce7' : method === 'POST' ? '#dbeafe' : method === 'DELETE' ? '#fee2e2' : '#fef9c3', padding: '2px 6px', borderRadius: 4, fontSize: '0.8rem' }}>{method}</code></td>
                  <td><code style={{ fontSize: '0.85rem' }}>{path}</code></td>
                  <td><span className={`badge ${auth === 'Public' ? 'badge-gray' : auth === 'Admin' ? 'badge-purple' : 'badge-green'}`}>{auth}</span></td>
                  <td className="text-sm">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


