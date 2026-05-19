const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { connectWithRetry } = require('./config/database');
const productRoutes = require('./routes/products');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(helmet());
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/products', productRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

const start = async () => {
  try {
    await connectWithRetry();
    app.listen(PORT, () => {
      console.log(`\n🚀 Product Service running on port ${PORT}`);
      console.log(`   Database: MySQL`);
      console.log(`   Health: http://localhost:${PORT}/api/products/health\n`);
    });
  } catch (err) {
    console.error('Failed to start Product Service:', err);
    process.exit(1);
  }
};

start();
