const mysql = require('mysql2/promise');
require('dotenv').config();

// Connection pool for MySQL using parameterized queries
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'personal_expense_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // Return DATE values as 'YYYY-MM-DD' strings to avoid timezone shifts
});

/**
 * Verifies database connectivity on server startup.
 */
async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log('MySQL connected successfully to database:', process.env.DB_NAME || 'personal_expense_db');
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
};
