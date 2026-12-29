import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';

const router = express.Router();
const DEMO_EMAIL = 'demo@salesportal.in';

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const rawEmail = req.body?.email;
    const password = req.body?.password;

    if (!isValidEmail(rawEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const email = rawEmail.trim().toLowerCase();
    if (email === DEMO_EMAIL) {
      return res.status(400).json({ error: 'This email is reserved for demo access.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email`,
      [email, passwordHash]
    );

    const user = { id: rows[0].id, email: rows[0].email, isDemo: false };
    const token = signAuthToken(user, false);
    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const rawEmail = req.body?.email;
    const password = req.body?.password;

    if (!isValidEmail(rawEmail) || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const email = rawEmail.trim().toLowerCase();
    const { rows } = await pool.query(
      `SELECT id, email, password_hash FROM users WHERE email = $1`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, rows[0].password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = { id: rows[0].id, email: rows[0].email, isDemo: false };
    const token = signAuthToken(user, false);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/demo (shared demo workspace stored in PostgreSQL)
router.post('/demo', async (_req, res, next) => {
  try {
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, 10);

    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
       RETURNING id, email`,
      [DEMO_EMAIL, passwordHash]
    );

    const user = { id: rows[0].id, email: rows[0].email, isDemo: true };
    const token = signAuthToken(user, true);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT id, email FROM users WHERE id = $1`, [
      req.user.id,
    ]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    return res.json({
      user: { id: rows[0].id, email: rows[0].email, isDemo: req.user.isDemo },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;