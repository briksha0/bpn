import express from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
const VALID_STATUSES = ['cash', 'online', 'pending'];
const VALID_UNITS = ['kg', 'g'];
const MAX_CUSTOMER_NAME_LENGTH = 120;

const SORT_COLUMNS = {
  date: 'date',
  quantity: "CASE WHEN unit = 'kg' THEN quantity * 1000 ELSE quantity END",
  rupee: 'rupee',
  pendingAmount: 'pending_amount',
};

router.use(requireAuth);

function singleQueryString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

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
  const rupee = Number(row.rupee);
  const pendingAmount = Number(row.pending_amount || 0);
  const clampedPending = Math.min(Math.max(pendingAmount, 0), rupee);

  return {
    id: row.id,
    date: row.date,
    customerName: row.customer_name || '',
    quantity: Number(row.quantity),
    unit: row.unit,
    rupee,
    paymentStatus: row.payment_status || 'cash',
    pendingAmount: Number(clampedPending.toFixed(2)),
    paidAmount: Math.max(0, Number((rupee - clampedPending).toFixed(2))),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateSalesPayload(body) {
  const { date, customerName, quantity, unit, rupee, paymentStatus, pendingAmount } = body || {};

  if (!isValidDateString(date)) {
    return { error: 'Please select a valid date (YYYY-MM-DD).' };
  }

  if (customerName !== undefined && customerName !== null && typeof customerName !== 'string') {
    return { error: 'Customer name must be text.' };
  }

  const cleanCustomerName =
    typeof customerName === 'string'
      ? customerName.trim().replace(/\s+/g, ' ')
      : '';

  if (cleanCustomerName.length > MAX_CUSTOMER_NAME_LENGTH) {
    return { error: `Customer name must be ${MAX_CUSTOMER_NAME_LENGTH} characters or fewer.` };
  }

  const parsedQty = Number(quantity);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
    return { error: 'Quantity must be greater than 0.' };
  }

  if (!VALID_UNITS.includes(unit)) {
    return { error: 'Unit must be kg or g.' };
  }

  const parsedRupee = Number(rupee);
  if (!Number.isFinite(parsedRupee) || parsedRupee < 0) {
    return { error: 'Rupee amount cannot be negative.' };
  }

  const normalizedStatus =
    typeof paymentStatus === 'string' && paymentStatus.trim()
      ? paymentStatus.trim().toLowerCase()
      : 'cash';

  if (!VALID_STATUSES.includes(normalizedStatus)) {
    return { error: 'Payment status must be cash, online, or pending.' };
  }

  let parsedPending;
  if (pendingAmount === undefined || pendingAmount === null || pendingAmount === '') {
    parsedPending = normalizedStatus === 'pending' ? parsedRupee : 0;
  } else {
    parsedPending = Number(pendingAmount);
  }

  if (!Number.isFinite(parsedPending) || parsedPending < 0) {
    return { error: 'Pending amount cannot be negative.' };
  }

  if (parsedPending > parsedRupee) {
    return { error: 'Pending amount cannot be greater than the rupee amount.' };
  }

  return {
    data: {
      date,
      customerName: cleanCustomerName,
      quantity: parsedQty,
      unit,
      rupee: Number(parsedRupee.toFixed(2)),
      paymentStatus: normalizedStatus,
      pendingAmount: Number(parsedPending.toFixed(2)),
    },
  };
}

// GET /api/sales
// Supports: date, fromDate, toDate, status, customer, unnamed, unit, minRupee, maxRupee, sortBy, sortDir
router.get('/', async (req, res, next) => {
  try {
    const filterDate = singleQueryString(req.query.date);
    const fromDate = singleQueryString(req.query.fromDate);
    const toDate = singleQueryString(req.query.toDate);
    const filterStatus = singleQueryString(req.query.status).toLowerCase();
    const filterCustomer = singleQueryString(req.query.customer);
    const filterUnnamed = singleQueryString(req.query.unnamed).toLowerCase();
    const filterUnit = singleQueryString(req.query.unit).toLowerCase();
    const rawMinRupee = singleQueryString(req.query.minRupee);
    const rawMaxRupee = singleQueryString(req.query.maxRupee);
    const sortBy = singleQueryString(req.query.sortBy) || 'date';
    const sortDir = singleQueryString(req.query.sortDir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const params = [req.user.id];
    let sql = `
      SELECT id, date, customer_name, quantity, unit, rupee, payment_status, pending_amount, created_at, updated_at
      FROM sales_entries
      WHERE user_id = $1
    `;

    // Exact date filter
    if (filterDate) {
      if (!isValidDateString(filterDate)) {
        return res.status(400).json({ error: 'Invalid date filter.' });
      }
      params.push(filterDate);
      sql += ` AND date = $${params.length}`;
    }

    // Date range filter
    if (fromDate) {
      if (!isValidDateString(fromDate)) {
        return res.status(400).json({ error: 'Invalid fromDate filter.' });
      }
    }
    if (toDate) {
      if (!isValidDateString(toDate)) {
        return res.status(400).json({ error: 'Invalid toDate filter.' });
      }
    }
    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({ error: 'From date cannot be after To date.' });
    }
    if (fromDate) {
      params.push(fromDate);
      sql += ` AND date >= $${params.length}`;
    }
    if (toDate) {
      params.push(toDate);
      sql += ` AND date <= $${params.length}`;
    }

    // Payment status filter
    if (filterStatus && filterStatus !== 'all') {
      if (!VALID_STATUSES.includes(filterStatus)) {
        return res.status(400).json({ error: 'Invalid status filter.' });
      }
      if (filterStatus === 'pending') {
        sql += ` AND (payment_status = 'pending' OR pending_amount > 0)`;
      } else {
        params.push(filterStatus);
        sql += ` AND payment_status = $${params.length} AND (rupee - pending_amount) > 0`;
      }
    }

    // Customer filter (unnamed OR partial match)
    if (filterUnnamed === 'true' || filterUnnamed === '1') {
      sql += ` AND TRIM(customer_name) = ''`;
    } else if (filterCustomer) {
      const escaped = filterCustomer.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      sql += ` AND customer_name ILIKE $${params.length} ESCAPE '\\'`;
    }

    // Unit filter
    if (filterUnit && filterUnit !== 'all') {
      if (!VALID_UNITS.includes(filterUnit)) {
        return res.status(400).json({ error: 'Invalid unit filter.' });
      }
      params.push(filterUnit);
      sql += ` AND unit = $${params.length}`;
    }

    // Rupee range filter
    let parsedMin = null;
    let parsedMax = null;

    if (rawMinRupee !== '') {
      parsedMin = Number(rawMinRupee);
      if (!Number.isFinite(parsedMin) || parsedMin < 0) {
        return res.status(400).json({ error: 'Invalid minRupee filter.' });
      }
    }
    if (rawMaxRupee !== '') {
      parsedMax = Number(rawMaxRupee);
      if (!Number.isFinite(parsedMax) || parsedMax < 0) {
        return res.status(400).json({ error: 'Invalid maxRupee filter.' });
      }
    }
    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      return res.status(400).json({ error: 'Minimum rupee cannot be greater than maximum rupee.' });
    }
    if (parsedMin !== null) {
      params.push(parsedMin);
      sql += ` AND rupee >= $${params.length}`;
    }
    if (parsedMax !== null) {
      params.push(parsedMax);
      sql += ` AND rupee <= $${params.length}`;
    }

    // Sorting (whitelisted expressions only)
    if (sortBy === 'customerName') {
      sql += ` ORDER BY LOWER(NULLIF(TRIM(customer_name), '')) ${sortDir} NULLS LAST, id DESC`;
    } else {
      const sortExpr = SORT_COLUMNS[sortBy] || 'date';
      sql += ` ORDER BY ${sortExpr} ${sortDir}, id DESC`;
    }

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
      `INSERT INTO sales_entries (user_id, date, customer_name, quantity, unit, rupee, payment_status, pending_amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, date, customer_name, quantity, unit, rupee, payment_status, pending_amount, created_at, updated_at`,
      [
        req.user.id,
        data.date,
        data.customerName,
        data.quantity,
        data.unit,
        data.rupee,
        data.paymentStatus,
        data.pendingAmount,
      ]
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
           customer_name = $2,
           quantity = $3,
           unit = $4,
           rupee = $5,
           payment_status = $6,
           pending_amount = $7,
           updated_at = NOW()
       WHERE id = $8 AND user_id = $9
       RETURNING id, date, customer_name, quantity, unit, rupee, payment_status, pending_amount, created_at, updated_at`,
      [
        data.date,
        data.customerName,
        data.quantity,
        data.unit,
        data.rupee,
        data.paymentStatus,
        data.pendingAmount,
        entryId,
        req.user.id,
      ]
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