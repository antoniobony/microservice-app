const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { getPool } = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// ─── Health Check ─────────────────────────────────────────────────────────────
router.get('/health', async (req, res) => {
  try {
    await getPool().query('SELECT 1');
    res.json({ status: 'healthy', service: 'product-service', db: 'mysql', timestamp: new Date() });
  } catch {
    res.status(503).json({ status: 'unhealthy', service: 'product-service' });
  }
});

// ─── List Products ────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 12;
  const offset = (page - 1) * limit;
  const { category, search, minPrice, maxPrice, sort = 'created_at', order = 'DESC' } = req.query;

  let whereClause = 'WHERE p.status = "active"';
  const params = [];

  if (category) {
    whereClause += ' AND c.slug = ?';
    params.push(category);
  }
  if (search) {
    whereClause += ' AND (p.name LIKE ? OR p.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (minPrice) {
    whereClause += ' AND p.price >= ?';
    params.push(parseFloat(minPrice));
  }
  if (maxPrice) {
    whereClause += ' AND p.price <= ?';
    params.push(parseFloat(maxPrice));
  }

  const validSortFields = { price: 'p.price', name: 'p.name', created_at: 'p.created_at', stock: 'p.stock' };
  const sortField = validSortFields[sort] || 'p.created_at';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  try {
    const [countRows] = await getPool().query(
      `SELECT COUNT(*) as total FROM products p LEFT JOIN categories c ON p.category_id = c.id ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await getPool().query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p LEFT JOIN categories c ON p.category_id = c.id
       ${whereClause} ORDER BY ${sortField} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    console.error('List products error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
});

// ─── Get Single Product ───────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch product' });
  }
});

// ─── Create Product (Admin) ───────────────────────────────────────────────────
router.post('/', authenticate, requireAdmin, [
  body('name').trim().isLength({ min: 2 }),
  body('price').isFloat({ min: 0 }),
  body('stock').optional().isInt({ min: 0 }),
  body('category_id').optional().isInt(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, description, price, stock = 0, category_id, image_url, sku, status = 'active' } = req.body;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  try {
    const [result] = await getPool().query(
      'INSERT INTO products (name, slug, description, price, stock, category_id, image_url, sku, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, slug, description, price, stock, category_id, image_url, sku, status]
    );

    const [newProduct] = await getPool().query(
      'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
      [result.insertId]
    );

    res.status(201).json({ success: true, message: 'Product created', data: newProduct[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Product with this name or SKU already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create product' });
  }
});

// ─── Update Product (Admin) ───────────────────────────────────────────────────
router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  const { name, description, price, stock, category_id, image_url, sku, status } = req.body;

  try {
    const [existing] = await getPool().query('SELECT id FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    await getPool().query(
      `UPDATE products SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        stock = COALESCE(?, stock),
        category_id = COALESCE(?, category_id),
        image_url = COALESCE(?, image_url),
        sku = COALESCE(?, sku),
        status = COALESCE(?, status)
       WHERE id = ?`,
      [name, description, price, stock, category_id, image_url, sku, status, req.params.id]
    );

    const [updated] = await getPool().query(
      'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
      [req.params.id]
    );

    res.json({ success: true, message: 'Product updated', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update product' });
  }
});

// ─── Delete Product (Admin) ───────────────────────────────────────────────────
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const [result] = await getPool().query(
      'UPDATE products SET status = "discontinued" WHERE id = ?',
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, message: 'Product discontinued' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete product' });
  }
});

// ─── Categories ───────────────────────────────────────────────────────────────
router.get('/meta/categories', async (req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT c.*, COUNT(p.id) as product_count FROM categories c LEFT JOIN products p ON c.id = p.category_id AND p.status = "active" GROUP BY c.id ORDER BY c.name'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
});

// ─── Update Stock ─────────────────────────────────────────────────────────────
router.patch('/:id/stock', authenticate, async (req, res) => {
  const { quantity, operation = 'set' } = req.body;

  try {
    let query;
    if (operation === 'increment') {
      query = 'UPDATE products SET stock = stock + ? WHERE id = ?';
    } else if (operation === 'decrement') {
      query = 'UPDATE products SET stock = GREATEST(0, stock - ?) WHERE id = ?';
    } else {
      query = 'UPDATE products SET stock = ? WHERE id = ?';
    }

    await getPool().query(query, [quantity, req.params.id]);
    const [updated] = await getPool().query('SELECT id, name, stock FROM products WHERE id = ?', [req.params.id]);

    res.json({ success: true, message: 'Stock updated', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update stock' });
  }
});

module.exports = router;
