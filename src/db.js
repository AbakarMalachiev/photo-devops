require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'app',
  user: process.env.DB_USER || 'app',
  password: process.env.DB_PASSWORD || 'change-me',
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS photo_orders (
      id SERIAL PRIMARY KEY,
      client TEXT NOT NULL,
      item TEXT NOT NULL,
      prints INTEGER NOT NULL CHECK (prints > 0),
      urgency TEXT NOT NULL CHECK (urgency IN ('standard', 'urgent', 'express')),
      ready_hours INTEGER NOT NULL CHECK (ready_hours > 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

module.exports = { pool, init };
