import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { initDb, pool } from './db.js';
import { getJwtSecret } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import salesRoutes from './routes/sales.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);
app.use(express.json());

// Health check for Render and uptime monitors
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    return res.status(503).json({ status: 'error', error: 'Database unavailable.' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/sales', salesRoutes);

// JSON 404 for unknown API paths
// JSON 404 for unknown API paths (works in both Express 4 and Express 5)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Serve built React app in production (single Render Web Service)
const distPath = path.resolve(__dirname, '../../dist'); // '../../dist' matches src/server; use '../dist' if moved to BPN/server
const indexHtml = path.join(distPath, 'index.html');

if (fs.existsSync(indexHtml)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET') {
      return res.sendFile(indexHtml);
    }
    return next();
  });
}

// Global error handler
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error.' });
});

async function start() {
  try {
    getJwtSecret(); // Fail fast in production if JWT_SECRET is missing
    await initDb();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();