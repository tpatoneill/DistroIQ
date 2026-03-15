const express = require('express');
const { verifyToken } = require('../middleware/auth');
const cache = require('../cache');
const { query } = require('../db/snowflake');

const router = express.Router();

// All dashboard routes require authentication
router.use(verifyToken);

function getPeriodDates(period) {
  const end = new Date();
  const start = new Date();
  const days = { '7d': 7, '30d': 30, '90d': 90 }[period] || 30;
  start.setDate(start.getDate() - days);
  const priorStart = new Date(start);
  priorStart.setDate(priorStart.getDate() - days);
  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
    priorStart: priorStart.toISOString().split('T')[0],
    priorEnd: start.toISOString().split('T')[0],
  };
}

function pctChange(current, prior) {
  if (!prior || prior === 0) return 0;
  return Math.round(((current - prior) / prior) * 1000) / 10;
}

// GET /api/dashboard/summary
router.get('/summary', async (req, res) => {
  try {
    const period = req.query.period || '30d';
    const cacheKey = `query:dashboard:summary:${period}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const dates = getPeriodDates(period);

    const summarySQL = `
      SELECT
        COALESCE(SUM(TOTAL_VALUE), 0) AS revenue,
        COUNT(*) AS orders,
        COALESCE(AVG(TOTAL_VALUE), 0) AS avg_order_value,
        CASE WHEN COUNT(*) = 0 THEN 0
             ELSE SUM(CASE WHEN STATUS = 'fulfilled' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)
        END AS fill_rate
      FROM ORDERS
      WHERE ORDER_DATE BETWEEN ? AND ?
    `;

    const [currentRows, priorRows] = await Promise.all([
      query(summarySQL, [dates.start, dates.end]),
      query(summarySQL, [dates.priorStart, dates.priorEnd]),
    ]);

    const cur = currentRows[0] || {};
    const pri = priorRows[0] || {};

    const data = {
      revenue: Math.round((Number(cur.REVENUE) || 0) * 100) / 100,
      orders: Number(cur.ORDERS) || 0,
      avg_order_value: Math.round((Number(cur.AVG_ORDER_VALUE) || 0) * 100) / 100,
      fill_rate: Math.round((Number(cur.FILL_RATE) || 0) * 10) / 10,
      vs_prior: {
        revenue_pct: pctChange(Number(cur.REVENUE) || 0, Number(pri.REVENUE) || 0),
        orders_pct: pctChange(Number(cur.ORDERS) || 0, Number(pri.ORDERS) || 0),
        aov_pct: pctChange(Number(cur.AVG_ORDER_VALUE) || 0, Number(pri.AVG_ORDER_VALUE) || 0),
        fill_rate_pct: pctChange(Number(cur.FILL_RATE) || 0, Number(pri.FILL_RATE) || 0),
      },
    };

    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('Dashboard summary error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard summary' });
  }
});

// GET /api/dashboard/revenue-by-period
router.get('/revenue-by-period', async (req, res) => {
  try {
    const period = req.query.period || '30d';
    const cacheKey = `query:dashboard:revenue-by-period:${period}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const dates = getPeriodDates(period);

    const sql = `
      SELECT
        DATE_TRUNC('week', ORDER_DATE) AS week_start,
        SUM(TOTAL_VALUE) AS revenue
      FROM ORDERS
      WHERE ORDER_DATE BETWEEN ? AND ?
        AND STATUS != 'cancelled'
      GROUP BY 1
      ORDER BY 1
    `;

    const rows = await query(sql, [dates.start, dates.end]);

    const weeks = rows.map(row => ({
      label: row.WEEK_START ? new Date(row.WEEK_START).toISOString().split('T')[0] : '',
      revenue: Math.round((Number(row.REVENUE) || 0) * 100) / 100,
    }));

    const data = { weeks };
    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('Revenue by period error:', err);
    res.status(500).json({ error: 'Failed to fetch revenue by period' });
  }
});

// GET /api/dashboard/by-region
router.get('/by-region', async (req, res) => {
  try {
    const period = req.query.period || '30d';
    const cacheKey = `query:dashboard:by-region:${period}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const dates = getPeriodDates(period);

    const sql = `
      SELECT
        REGION,
        SUM(TOTAL_VALUE) AS revenue,
        SUM(TOTAL_VALUE) * 100.0 / SUM(SUM(TOTAL_VALUE)) OVER () AS pct
      FROM ORDERS
      WHERE ORDER_DATE BETWEEN ? AND ?
        AND STATUS != 'cancelled'
      GROUP BY REGION
      ORDER BY revenue DESC
    `;

    const rows = await query(sql, [dates.start, dates.end]);

    const regions = rows.map(row => ({
      region: row.REGION || '',
      revenue: Math.round((Number(row.REVENUE) || 0) * 100) / 100,
      pct: Math.round((Number(row.PCT) || 0) * 10) / 10,
    }));

    const data = { regions };
    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('By region error:', err);
    res.status(500).json({ error: 'Failed to fetch revenue by region' });
  }
});

// GET /api/dashboard/recent-orders
router.get('/recent-orders', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const cacheKey = `query:dashboard:recent-orders:${limit}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const sql = `
      SELECT
        o.ORDER_ID, a.ACCOUNT_NAME, o.REGION,
        o.TOTAL_VALUE, o.STATUS, o.ORDER_DATE
      FROM ORDERS o
      JOIN ACCOUNTS a ON o.ACCOUNT_ID = a.ACCOUNT_ID
      ORDER BY o.ORDER_DATE DESC
      LIMIT ?
    `;

    const rows = await query(sql, [limit]);

    const data = rows.map(row => ({
      order_id: row.ORDER_ID,
      account_name: row.ACCOUNT_NAME,
      region: row.REGION,
      total_value: Math.round((Number(row.TOTAL_VALUE) || 0) * 100) / 100,
      status: row.STATUS,
      order_date: row.ORDER_DATE ? new Date(row.ORDER_DATE).toISOString() : null,
    }));

    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('Recent orders error:', err);
    res.status(500).json({ error: 'Failed to fetch recent orders' });
  }
});

module.exports = router;
