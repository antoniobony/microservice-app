const mysql = require('mysql2/promise');

let pool;

const createPool = () => {
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'mysql_user',
    password: process.env.DB_PASSWORD || 'mysql123',
    database: process.env.DB_NAME || 'products_db',
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0,
    timezone: '+00:00',
  });
  return pool;
};

const getPool = () => {
  if (!pool) createPool();
  return pool;
};

const connectWithRetry = async (retries = 10, delay = 3000) => {
  createPool();
  for (let i = 0; i < retries; i++) {
    try {
      const connection = await pool.getConnection();
      console.log('✅ Connected to MySQL');
      connection.release();
      return;
    } catch (err) {
      console.log(`⏳ MySQL not ready, retrying (${i + 1}/${retries})...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('Failed to connect to MySQL after retries');
};

module.exports = { getPool, connectWithRetry };
