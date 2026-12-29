import express from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

function parseEntryId(rawId) {
  if (!/^\d+$/.test(rawId)) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function formatEntry(row) {
  return {
    id: row.id,
    date: row.date,
    quantity: Number(row.quantity),
    unit: row.unit,
    rupee: Number(row.rupee),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateSalesPayload(body) {
  const { date, quantity, unit, rupee } = body || {};

  if (!isValidDateString(date)) {
    return { error: 'Please select a valid date (YYYY-MM-DD).' };
  }

  const parsedQty = Number(quantity);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
    return { error: 'Quantity must be greater than 0.' };
  }

  if (unit !== 'kg' && unit !== 'g') {
    return { error: 'Unit must be kg or g.' };
  }

  const parsedRupee = Number(rupee);
  if (!Number.isFinite(parsedRupee) || parsedRupee < 0) {
    return { error: 'Rupee amount cannot be negative.' };
  }

  return {
    data: {
      date,
      quantity: parsedQty,
      unit,
      rupee: parsedRupee,
    },
  };
}

// GET /api/sales (?date=YYYY-MM-DD optional)
router.get('/', async (req, res, next) => {
  try {
    const filterDate = req.query.date;
    const params = [req.user.id];
    let sql = `
      SELECT id, date, quantity, unit, rupee, created_at, updated_at
      FROM sales_entries
      WHERE user_id = $1
    `;

    if (filterDate) {
      if (!isValidDateString(filterDate)) {
        return res.status(400).json({ error: 'Invalid date filter.' });
      }
      params.push(filterDate);
      sql += ` AND date = $2`;
    }

    sql += ` ORDER BY date DESC, id DESC`;

    const { rows } = await pool.query(sql, params);
    return res.json(rows.map(formatEntry));
  } catch (err) {
    return next(err);
  }
});

// POST /api/sales
router.post('/', async (req, res, next) => {
  try {
    const { error, data } = validateSalesPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const { rows } = await pool.query(
      `INSERT INTO sales_entries (user_id, date, quantity, unit, rupee)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, date, quantity, unit, rupee, created_at, updated_at`,
      [req.user.id, data.date, data.quantity, data.unit, data.rupee]
    );

    return res.status(201).json(formatEntry(rows[0]));
  } catch (err) {
    return next(err);
  }
});

// PUT /api/sales/:id
router.put('/:id', async (req, res, next) => {
  try {
    const entryId = parseEntryId(req.params.id);
    if (!entryId) {
      return res.status(400).json({ error: 'Invalid entry ID.' });
    }

    const { error, data } = validateSalesPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const { rows } = await pool.query(
      `UPDATE sales_entries
       SET date = $1,
           quantity = $2,
           unit = $3,
           rupee = $4,
           updated_at = NOW()
       WHERE id = $5 AND user_id = $6
       RETURNING id, date, quantity, unit, rupee, created_at, updated_at`,
      [data.date, data.quantity, data.unit, data.rupee, entryId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Sales entry not found.' });
    }

    return res.json(formatEntry(rows[0]));
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/sales/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const entryId = parseEntryId(req.params.id);
    if (!entryId) {
      return res.status(400).json({ error: 'Invalid entry ID.' });
    }

    const { rows } = await pool.query(
      `DELETE FROM sales_entries
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [entryId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Sales entry not found.' });
    }

    return res.json({ deletedId: rows[0].id });
  } catch (err) {
    return next(err);
  }
});

export default router;