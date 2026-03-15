const express = require('express');
const { verifyToken } = require('../middleware/auth');
const cache = require('../cache');
const { query } = require('../db/snowflake');
const { generateInsight, generateForecast, askQuestion } = require('../services/ai');

const router = express.Router();

const ONE_HOUR = 60 * 60 * 1000;

// All AI routes require authentication
router.use(verifyToken);

// ── Helpers (mirror dashboard.js logic) ──────────────────────────────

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

async function fetchSummary(period) {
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

  return {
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
}

async function fetchRegions(period) {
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

  return rows.map(row => ({
    region: row.REGION || '',
    revenue: Math.round((Number(row.REVENUE) || 0) * 100) / 100,
    pct: Math.round((Number(row.PCT) || 0) * 10) / 10,
  }));
}

async function fetchWeeklyRevenue(period) {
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

  return rows.map(row => ({
    label: row.WEEK_START ? new Date(row.WEEK_START).toISOString().split('T')[0] : '',
    revenue: Math.round((Number(row.REVENUE) || 0) * 100) / 100,
  }));
}

// ── GET /api/ai/insight ──────────────────────────────────────────────

router.get('/insight', async (req, res) => {
  try {
    const period = req.query.period || '30d';
    const cacheKey = `query:ai:insight:${period}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const [summary, regions] = await Promise.all([
      fetchSummary(period),
      fetchRegions(period),
    ]);

    const topRegion = regions[0] || { region: 'N/A', revenue: 0, pct: 0 };

    const insight = await generateInsight(summary, topRegion, period);

    const data = { insight };
    cache.set(cacheKey, data, ONE_HOUR);
    res.json(data);
  } catch (err) {
    console.error('AI insight error:', err);
    res.status(500).json({ error: 'Failed to generate insight' });
  }
});

// ── GET /api/ai/forecast ─────────────────────────────────────────────

router.get('/forecast', async (req, res) => {
  try {
    const weeks = parseInt(req.query.weeks, 10) || 4;
    const cacheKey = `query:ai:forecast:${weeks}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    // Fetch a wider window of historical data for better forecasting
    const weeklyData = await fetchWeeklyRevenue('90d');

    const forecast = await generateForecast(weeklyData, weeks);

    const data = { forecast, historical: weeklyData };
    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error('AI forecast error:', err);
    res.status(500).json({ error: 'Failed to generate forecast' });
  }
});

// ── POST /api/ai/ask ─────────────────────────────────────────────────

router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'question is required' });
    }

    const [summary, regions] = await Promise.all([
      fetchSummary('30d'),
      fetchRegions('30d'),
    ]);

    const topRegion = regions[0] ? regions[0].region : 'N/A';

    const answer = await askQuestion(question, summary, topRegion);
    res.json({ answer });
  } catch (err) {
    console.error('AI ask error:', err);
    res.status(500).json({ error: 'Failed to answer question' });
  }
});

module.exports = router;
