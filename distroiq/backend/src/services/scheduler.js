/**
 * Scheduled Reports Service
 *
 * Uses node-cron to run scheduled report jobs and Nodemailer
 * to email the results.
 */

const cron = require('node-cron');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const { generatePDF } = require('./pdf');
const { query } = require('../db/snowflake');

const activeCrons = new Map();

// Create mail transporter (configure via env vars)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: parseInt(process.env.SMTP_PORT, 10) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

/**
 * Fetch report data from Snowflake based on type and filters.
 */
async function fetchReportData(type, period, filters) {
  const periodDates = getPeriodDates(period || '30d');
  const conditions = ['ORDER_DATE BETWEEN ? AND ?'];
  const binds = [periodDates.start, periodDates.end];

  if (filters) {
    if (filters.region) {
      conditions.push('o.REGION = ?');
      binds.push(filters.region);
    }
    if (filters.status) {
      conditions.push('o.STATUS = ?');
      binds.push(filters.status);
    }
    if (filters.rep_id) {
      conditions.push('o.REP_ID = ?');
      binds.push(filters.rep_id);
    }
  }

  const whereClause = conditions.join(' AND ');

  // Summary metrics
  const summarySQL = `
    SELECT
      COALESCE(SUM(TOTAL_VALUE), 0) AS revenue,
      COUNT(*) AS orders,
      COALESCE(AVG(TOTAL_VALUE), 0) AS avg_order_value,
      CASE WHEN COUNT(*) = 0 THEN 0
           ELSE SUM(CASE WHEN STATUS = 'fulfilled' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)
      END AS fill_rate
    FROM ORDERS o
    WHERE ${whereClause}
  `;
  const summaryRows = await query(summarySQL, binds);
  const s = summaryRows[0] || {};

  const metrics = {
    revenue: Math.round((Number(s.REVENUE) || 0) * 100) / 100,
    orders: Number(s.ORDERS) || 0,
    avg_order_value: Math.round((Number(s.AVG_ORDER_VALUE) || 0) * 100) / 100,
    fill_rate: Math.round((Number(s.FILL_RATE) || 0) * 10) / 10,
  };

  // Orders
  const ordersSQL = `
    SELECT
      o.ORDER_ID, a.ACCOUNT_NAME, o.REGION,
      o.TOTAL_VALUE, o.STATUS, o.ORDER_DATE,
      o.SHIP_DATE, r.REP_NAME, o.LINE_ITEMS
    FROM ORDERS o
    JOIN ACCOUNTS a ON o.ACCOUNT_ID = a.ACCOUNT_ID
    JOIN REPS r ON o.REP_ID = r.REP_ID
    WHERE ${whereClause}
    ORDER BY o.ORDER_DATE DESC
    LIMIT 500
  `;
  const orderRows = await query(ordersSQL, binds);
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

  // Region breakdown
  const regionSQL = `
    SELECT
      o.REGION,
      SUM(o.TOTAL_VALUE) AS revenue,
      SUM(o.TOTAL_VALUE) * 100.0 / NULLIF(SUM(SUM(o.TOTAL_VALUE)) OVER (), 0) AS pct
    FROM ORDERS o
    WHERE ${whereClause} AND o.STATUS != 'cancelled'
    GROUP BY o.REGION
    ORDER BY revenue DESC
  `;
  let regions = [];
  try {
    const regionRows = await query(regionSQL, binds);
    regions = regionRows.map(r => ({
      region: r.REGION || '',
      revenue: Math.round((Number(r.REVENUE) || 0) * 100) / 100,
      pct: Math.round((Number(r.PCT) || 0) * 10) / 10,
    }));
  } catch (err) {
    console.error('Region query failed:', err.message);
  }

  // Rep performance
  const repSQL = `
    SELECT
      r.REP_NAME,
      COUNT(*) AS orders,
      SUM(o.TOTAL_VALUE) AS revenue,
      AVG(o.TOTAL_VALUE) AS avg_order_value
    FROM ORDERS o
    JOIN REPS r ON o.REP_ID = r.REP_ID
    WHERE ${whereClause}
    GROUP BY r.REP_NAME
    ORDER BY revenue DESC
  `;
  let reps = [];
  try {
    const repRows = await query(repSQL, binds);
    reps = repRows.map(r => ({
      rep_name: r.REP_NAME || '',
      orders: Number(r.ORDERS) || 0,
      revenue: Math.round((Number(r.REVENUE) || 0) * 100) / 100,
      avg_order_value: Math.round((Number(r.AVG_ORDER_VALUE) || 0) * 100) / 100,
    }));
  } catch (err) {
    console.error('Rep query failed:', err.message);
  }

  return { metrics, orders, regions, reps, period: period || '30d' };
}

function getPeriodDates(period) {
  const end = new Date();
  const start = new Date();
  const days = { '7d': 7, '30d': 30, '90d': 90 }[period] || 30;
  start.setDate(start.getDate() - days);
  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

/**
 * Send a scheduled report: fetch data, generate PDF, email to recipients.
 */
async function sendReport(schedule) {
  const jobId = uuidv4();
  console.log(`[Scheduler] Running scheduled report "${schedule.name}" (job ${jobId})`);

  try {
    const filters = typeof schedule.filters === 'string'
      ? JSON.parse(schedule.filters)
      : schedule.filters;

    const data = await fetchReportData(schedule.type, schedule.period, filters);
    const pdfPath = await generatePDF(jobId, schedule.type, data);

    const emails = typeof schedule.emails === 'string'
      ? JSON.parse(schedule.emails)
      : schedule.emails;

    const recipientList = Array.isArray(emails) ? emails.join(', ') : emails;

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"DistroIQ Reports" <reports@distroiq.com>',
      to: recipientList,
      subject: `DistroIQ Report: ${schedule.name}`,
      text: `Your scheduled report "${schedule.name}" is attached.\n\nReport Type: ${schedule.type}\nPeriod: ${schedule.period || 'Last 30 days'}\nGenerated: ${new Date().toLocaleString()}`,
      attachments: [
        {
          filename: `${schedule.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
          path: pdfPath,
        },
      ],
    });

    console.log(`[Scheduler] Report "${schedule.name}" sent to ${recipientList}`);
  } catch (err) {
    console.error(`[Scheduler] Failed to send report "${schedule.name}":`, err);
  }
}

/**
 * Register a scheduled report job.
 * @param {Object} schedule - { id, name, type, period, filters, cron, emails }
 */
function registerSchedule(schedule) {
  // Remove existing job if re-registering
  removeSchedule(schedule.id);

  if (!cron.validate(schedule.cron)) {
    console.error(`[Scheduler] Invalid cron expression "${schedule.cron}" for schedule "${schedule.name}"`);
    return;
  }

  const job = cron.schedule(schedule.cron, () => sendReport(schedule), {
    scheduled: true,
    timezone: process.env.REPORT_TIMEZONE || 'America/New_York',
  });

  activeCrons.set(schedule.id, { schedule, job });
  console.log(`[Scheduler] Registered schedule "${schedule.name}" with cron "${schedule.cron}"`);
}

/**
 * Remove a scheduled report job.
 * @param {string} id - Schedule ID
 */
function removeSchedule(id) {
  const entry = activeCrons.get(id);
  if (entry && entry.job) {
    entry.job.stop();
  }
  activeCrons.delete(id);
}

/**
 * Load all scheduled reports from the database and register them.
 * @param {Object} db - better-sqlite3 database instance
 */
function loadAllSchedules(db) {
  try {
    const rows = db.prepare('SELECT * FROM scheduled_reports').all();
    rows.forEach(row => {
      registerSchedule({
        id: row.id,
        name: row.name,
        type: row.type,
        period: row.period,
        filters: row.filters ? JSON.parse(row.filters) : null,
        cron: row.cron,
        emails: JSON.parse(row.emails),
      });
    });
    console.log(`[Scheduler] Loaded ${rows.length} scheduled reports`);
  } catch (err) {
    console.error('[Scheduler] Failed to load schedules:', err);
  }
}

module.exports = { registerSchedule, removeSchedule, loadAllSchedules, sendReport, fetchReportData };
