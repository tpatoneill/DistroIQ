const express = require('express');
const { verifyToken } = require('../middleware/auth');
const cache = require('../cache');
const { query } = require('../db/snowflake');

const router = express.Router();

// All order routes require authentication
router.use(verifyToken);

function getPeriodDates(period) {
  if (!period) return null;
  const end = new Date();
  const start = new Date();
  const days = { '7d': 7, '30d': 30, '90d': 90 }[period] || 30;
  start.setDate(start.getDate() - days);
  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

// GET /api/orders
router.get('/', async (req, res) => {
  try {
    const { period, region, status, rep_id, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const pageSize = parseInt(limit, 10) || 20;
    const offset = (pageNum - 1) * pageSize;

    const cacheKey = `query:orders:list:${period}:${region}:${status}:${rep_id}:${pageNum}:${pageSize}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const periodDates = getPeriodDates(period);

    // Build dynamic WHERE clause
    const conditions = ['1=1'];
    const binds = [];

    if (periodDates) {
      conditions.push('o.ORDER_DATE BETWEEN ? AND ?');
      binds.push(periodDates.start, periodDates.end);
    }
    if (region) {
      conditions.push('o.REGION = ?');
      binds.push(region);
    }
    if (status) {
      conditions.push('o.STATUS = ?');
      binds.push(status);
    }
    if (rep_id) {
      conditions.push('o.REP_ID = ?');
      binds.push(rep_id);
    }

    const whereClause = conditions.join(' AND ');

    // Count query for total
    const countSQL = `
      SELECT COUNT(*) AS total
      FROM ORDERS o
      JOIN ACCOUNTS a ON o.ACCOUNT_ID = a.ACCOUNT_ID
      JOIN REPS r ON o.REP_ID = r.REP_ID
      WHERE ${whereClause}
    `;

    // Data query
    const dataSQL = `
      SELECT
        o.ORDER_ID, a.ACCOUNT_NAME, o.REGION,
        o.TOTAL_VALUE, o.STATUS, o.ORDER_DATE,
        o.SHIP_DATE, r.REP_NAME, o.LINE_ITEMS
      FROM ORDERS o
      JOIN ACCOUNTS a ON o.ACCOUNT_ID = a.ACCOUNT_ID
      JOIN REPS r ON o.REP_ID = r.REP_ID
      WHERE ${whereClause}
      ORDER BY o.ORDER_DATE DESC
      LIMIT ? OFFSET ?
    `;

    const dataBinds = [...binds, pageSize, offset];

    const [countRows, orderRows] = await Promise.all([
      query(countSQL, binds),
      query(dataSQL, dataBinds),
    ]);

    const total = Number(countRows[0]?.TOTAL) || 0;

    const orders = orderRows.map(row => ({
      order_id: row.ORDER_ID,
      account_name: row.ACCOUNT_NAME,
      region: row.REGION,
      total_value: Math.round((Number(row.TOTAL_VALUE) || 0) * 100) / 100,
      status: row.STATUS,
      order_date: row.ORDER_DATE ? new Date(row.ORDER_DATE).toISOString() : null,
      ship_date: row.SHIP_DATE ? new Date(row.SHIP_DATE).toISOString() : null,
      rep_name: row.REP_NAME,
      line_items: Number(row.LINE_ITEMS) || 0,
    }));

    const data = { orders, total, page: pageNum };
    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('Orders list error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `query:orders:detail:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const headerSQL = `
      SELECT o.*, a.ACCOUNT_NAME, a.TIER, r.REP_NAME
      FROM ORDERS o
      JOIN ACCOUNTS a ON o.ACCOUNT_ID = a.ACCOUNT_ID
      JOIN REPS r ON o.REP_ID = r.REP_ID
      WHERE o.ORDER_ID = ?
    `;

    const linesSQL = `
      SELECT ol.*, p.PRODUCT_NAME, p.CATEGORY
      FROM ORDER_LINES ol
      JOIN PRODUCTS p ON ol.PRODUCT_ID = p.PRODUCT_ID
      WHERE ol.ORDER_ID = ?
    `;

    const [headerRows, lineRows] = await Promise.all([
      query(headerSQL, [id]),
      query(linesSQL, [id]),
    ]);

    if (!headerRows || headerRows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const h = headerRows[0];

    const data = {
      order_id: h.ORDER_ID,
      account_id: h.ACCOUNT_ID,
      account_name: h.ACCOUNT_NAME,
      tier: h.TIER,
      region: h.REGION,
      total_value: Math.round((Number(h.TOTAL_VALUE) || 0) * 100) / 100,
      status: h.STATUS,
      order_date: h.ORDER_DATE ? new Date(h.ORDER_DATE).toISOString() : null,
      ship_date: h.SHIP_DATE ? new Date(h.SHIP_DATE).toISOString() : null,
      rep_id: h.REP_ID,
      rep_name: h.REP_NAME,
      warehouse_id: h.WAREHOUSE_ID,
      line_items: Number(h.LINE_ITEMS) || 0,
      lines: lineRows.map(ln => ({
        line_id: ln.LINE_ID,
        order_id: ln.ORDER_ID,
        product_id: ln.PRODUCT_ID,
        product_name: ln.PRODUCT_NAME,
        category: ln.CATEGORY,
        quantity: Number(ln.QUANTITY) || 0,
        unit_price: Math.round((Number(ln.UNIT_PRICE) || 0) * 100) / 100,
        discount_pct: Number(ln.DISCOUNT_PCT) || 0,
      })),
    };

    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('Order detail error:', err);
    res.status(500).json({ error: 'Failed to fetch order detail' });
  }
});

module.exports = router;
