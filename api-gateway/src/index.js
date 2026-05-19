const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_2024';

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('combined'));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many auth attempts, please try again later' },
});

app.use(generalLimiter);

// ─── Auth Middleware ───────────────────────────────────────────────────────────
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Access token required' });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    req.headers['x-user-id'] = req.user.id;
    req.headers['x-user-email'] = req.user.email;
    req.headers['x-user-role'] = req.user.role;
    next();
  } catch {
    res.status(403).json({ success: false, message: 'Invalid or expired token' });
  }
};

// ─── Proxy Options ────────────────────────────────────────────────────────────
const proxyOptions = (target) => ({
  target,
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      console.error(`Proxy error to ${target}:`, err.message);
      res.status(502).json({ success: false, message: 'Service temporarily unavailable' });
    },
  },
});

// ─── Gateway Info ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: 'API Gateway',
    version: '1.0.0',
    services: {
      'user-service': `${USER_SERVICE_URL}`,
      'product-service': `${PRODUCT_SERVICE_URL}`,
    },
    routes: {
      'POST /api/users/register': 'Register new user',
      'POST /api/users/login': 'Login',
      'GET /api/users/profile': 'Get profile (auth required)',
      'PUT /api/users/profile': 'Update profile (auth required)',
      'GET /api/users': 'List users (admin only)',
      'GET /api/products': 'List products',
      'GET /api/products/:id': 'Get product',
      'POST /api/products': 'Create product (admin only)',
      'PUT /api/products/:id': 'Update product (admin only)',
      'DELETE /api/products/:id': 'Delete product (admin only)',
      'GET /api/products/meta/categories': 'List categories',
    },
    timestamp: new Date(),
  });
});

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'api-gateway',
    uptime: process.uptime(),
    timestamp: new Date(),
  });
});

// ─── User Service Routes ──────────────────────────────────────────────────────
// Public auth routes
app.use('/api/users/register', authLimiter, createProxyMiddleware(proxyOptions(USER_SERVICE_URL)));
app.use('/api/users/login', authLimiter, createProxyMiddleware(proxyOptions(USER_SERVICE_URL)));
app.use('/api/users/verify', createProxyMiddleware(proxyOptions(USER_SERVICE_URL)));

// Protected user routes
app.use('/api/users', authenticate, createProxyMiddleware(proxyOptions(USER_SERVICE_URL)));

// ─── Product Service Routes ───────────────────────────────────────────────────
// Public product routes (GET only)
app.get('/api/products', createProxyMiddleware(proxyOptions(PRODUCT_SERVICE_URL)));
app.get('/api/products/meta/categories', createProxyMiddleware(proxyOptions(PRODUCT_SERVICE_URL)));
app.get('/api/products/health', createProxyMiddleware(proxyOptions(PRODUCT_SERVICE_URL)));
app.get('/api/products/:id', createProxyMiddleware(proxyOptions(PRODUCT_SERVICE_URL)));

// Protected product routes (mutations require auth)
app.use('/api/products', authenticate, createProxyMiddleware(proxyOptions(PRODUCT_SERVICE_URL)));

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found on gateway` });
});

app.listen(PORT, () => {
  console.log(`\n🌐 API Gateway running on port ${PORT}`);
  console.log(`   → User Service:    ${USER_SERVICE_URL}`);
  console.log(`   → Product Service: ${PRODUCT_SERVICE_URL}`);
  console.log(`   Dashboard: http://localhost:${PORT}\n`);
});
