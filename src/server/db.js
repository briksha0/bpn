import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Pool, types } = pg;

// Keep PostgreSQL DATE values as exact 'YYYY-MM-DD' strings (prevents UTC day shift)
types.setTypeParser(1082, (val) => val);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Missing DATABASE_URL environment variable.');
  process.exit(1);
}

const isLocalHost =
  connectionString.includes('localhost') || connectionString.includes('127.0.0.1');

const sslConfig =
  process.env.DATABASE_SSL === 'true'
    ? { rejectUnauthorized: false }
    : process.env.DATABASE_SSL === 'false' || isLocalHost
      ? false
      : { rejectUnauthorized: false };

export const pool = new Pool({
  connectionString,
  ssl: sslConfig,
});

export async function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);
}