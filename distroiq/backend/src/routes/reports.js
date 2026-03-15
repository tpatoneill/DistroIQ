const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { verifyToken, requireRole } = require('../middleware/auth');
const { generatePDF, generateCSV } = require('../services/pdf');
const { fetchReportData, registerSchedule, removeSchedule } = require('../services/scheduler');

const router = express.Router();

// ---------------------------------------------------------------------------
// SQLite setup — same data directory as auth.js
// ---------------------------------------------------------------------------
const dbPath = path.join(__dirname, '..', '..', 'data', 'distroiq.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS report_jobs (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    period TEXT,
    filters TEXT,
    format TEXT DEFAULT 'pdf',
    status TEXT DEFAULT 'pending',
    download_url TEXT,
    created_at TEXT,
    created_by TEXT
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS scheduled_reports (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    period TEXT,
    filters TEXT,
    cron TEXT NOT NULL,
    emails TEXT NOT NULL,
    created_at TEXT,
    created_by TEXT
  )
`);

// Directory where generated report files are stored
const reportsDir = path.join(__dirname, '..', '..', 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

// ---------------------------------------------------------------------------
// All report routes require authentication
// ---------------------------------------------------------------------------
router.use(verifyToken);

// ---------------------------------------------------------------------------
// POST /api/reports/generate — admin and analyst only (viewer blocked)
// ---------------------------------------------------------------------------
router.post('/generate', requireRole('admin', 'analyst'), (req, res) => {
  try {
    const { type, period, filters, format } = req.body;

    if (!type || !format) {
      return res.status(400).json({ error: 'type and format are required' });
    }

    const job_id = uuidv4();
    const now = new Date().toISOString();
    const filtersJson = filters ? JSON.stringify(filters) : null;

    db.prepare(
      `INSERT INTO report_jobs (id, type, period, filters, format, status, download_url, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, 'pending', NULL, ?, ?)`
    ).run(job_id, type, period || null, filtersJson, format, now, req.user.id);

    // Async report generation
    (async () => {
      try {
        db.prepare(
          `UPDATE report_jobs SET status = 'processing' WHERE id = ?`
        ).run(job_id);

        const data = await fetchReportData(type, period, filters);

        if (format === 'csv') {
          await generateCSV(job_id, type, data);
        } else {
          await generatePDF(job_id, type, data);
        }

        const downloadUrl = `/api/reports/download/${job_id}`;
        db.prepare(
          `UPDATE report_jobs SET status = 'completed', download_url = ? WHERE id = ?`
        ).run(downloadUrl, job_id);
      } catch (err) {
        console.error('Report generation error:', err);
        db.prepare(
          `UPDATE report_jobs SET status = 'failed' WHERE id = ?`
        ).run(job_id);
      }
    })();

    res.status(202).json({ job_id });
  } catch (err) {
    console.error('Generate report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/reports/status/:job_id
// ---------------------------------------------------------------------------
router.get('/status/:job_id', (req, res) => {
  try {
    const job = db.prepare('SELECT * FROM report_jobs WHERE id = ?').get(req.params.job_id);
    if (!job) {
      return res.status(404).json({ error: 'Report job not found' });
    }

    const response = { status: job.status };
    if (job.download_url) {
      response.download_url = job.download_url;
    }
    res.json(response);
  } catch (err) {
    console.error('Status lookup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/reports/history — returns jobs created by the authenticated user
// ---------------------------------------------------------------------------
router.get('/history', (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT * FROM report_jobs WHERE created_by = ? ORDER BY created_at DESC'
    ).all(req.user.id);

    res.json(rows.map((r) => ({
      ...r,
      filters: r.filters ? JSON.parse(r.filters) : null,
    })));
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/reports/download/:job_id — serve the generated file
// ---------------------------------------------------------------------------
router.get('/download/:job_id', (req, res) => {
  try {
    const job = db.prepare('SELECT * FROM report_jobs WHERE id = ?').get(req.params.job_id);
    if (!job) {
      return res.status(404).json({ error: 'Report job not found' });
    }
    if (job.status !== 'completed') {
      return res.status(400).json({ error: 'Report is not ready for download' });
    }

    const ext = job.format === 'csv' ? 'csv' : 'pdf';
    const filePath = path.join(reportsDir, `${job.id}.${ext}`);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Report file not found on disk' });
    }

    const contentType = ext === 'csv' ? 'text/csv' : 'application/pdf';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="report-${job.id}.${ext}"`);
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/reports/schedule — admin and analyst only
// ---------------------------------------------------------------------------
router.post('/schedule', requireRole('admin', 'analyst'), (req, res) => {
  try {
    const { name, type, period, filters, cron, emails } = req.body;

    if (!name || !type || !cron || !emails) {
      return res.status(400).json({ error: 'name, type, cron, and emails are required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();
    const filtersJson = filters ? JSON.stringify(filters) : null;
    const emailsJson = JSON.stringify(emails);

    db.prepare(
      `INSERT INTO scheduled_reports (id, name, type, period, filters, cron, emails, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, name, type, period || null, filtersJson, cron, emailsJson, now, req.user.id);

    // Register the cron job
    registerSchedule({
      id,
      name,
      type,
      period: period || null,
      filters: filters || null,
      cron,
      emails,
    });

    res.status(201).json({
      id,
      name,
      type,
      period: period || null,
      filters: filters || null,
      cron,
      emails,
      created_at: now,
      created_by: req.user.id,
    });
  } catch (err) {
    console.error('Schedule report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/reports/scheduled — list all scheduled reports
// ---------------------------------------------------------------------------
router.get('/scheduled', (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT * FROM scheduled_reports ORDER BY created_at DESC'
    ).all();

    res.json(rows.map((r) => ({
      ...r,
      filters: r.filters ? JSON.parse(r.filters) : null,
      emails: JSON.parse(r.emails),
    })));
  } catch (err) {
    console.error('Scheduled list error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/reports/scheduled/:id — admin and analyst only (viewer blocked)
// ---------------------------------------------------------------------------
router.delete('/scheduled/:id', requireRole('admin', 'analyst'), (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT id FROM scheduled_reports WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Scheduled report not found' });
    }

    db.prepare('DELETE FROM scheduled_reports WHERE id = ?').run(id);
    removeSchedule(id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete scheduled report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
