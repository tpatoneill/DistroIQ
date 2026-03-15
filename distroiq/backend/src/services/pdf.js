/**
 * PDF & CSV Generation Service
 *
 * Uses Puppeteer to render HTML templates to PDF files.
 * Also provides CSV generation for tabular report data.
 */

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const REPORTS_DIR = path.join(__dirname, '..', '..', 'reports');

/**
 * Generate a PDF report.
 * @param {string} jobId - Unique report job ID
 * @param {string} type - Report type
 * @param {Object} data - Report data to render
 * @returns {Promise<string>} Path to the generated PDF file
 */
async function generatePDF(jobId, type, data) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const outputPath = path.join(REPORTS_DIR, `${jobId}.pdf`);

  const browser = await puppeteer.launch({ headless: 'new' });
  try {
    const page = await browser.newPage();
    const html = buildReportHTML(type, data);
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' },
    });
  } finally {
    await browser.close();
  }
  return outputPath;
}

/**
 * Generate a CSV report.
 * @param {string} jobId - Unique report job ID
 * @param {string} type - Report type
 * @param {Object} data - Report data to render
 * @returns {Promise<string>} Path to the generated CSV file
 */
async function generateCSV(jobId, type, data) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const outputPath = path.join(REPORTS_DIR, `${jobId}.csv`);

  const { orders = [], metrics = {} } = data;

  const lines = [];

  // Summary header
  lines.push(`# DistroIQ Report: ${formatReportType(type)}`);
  lines.push(`# Period: ${data.period || 'N/A'}`);
  lines.push(`# Generated: ${new Date().toISOString()}`);
  lines.push('');

  // Metrics section
  if (metrics.revenue !== undefined) {
    lines.push('# Summary Metrics');
    lines.push('Metric,Value');
    lines.push(`Total Revenue,"$${Number(metrics.revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}"`);
    lines.push(`Total Orders,${metrics.orders || 0}`);
    lines.push(`Avg Order Value,"$${Number(metrics.avg_order_value || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}"`);
    lines.push(`Fill Rate,${Number(metrics.fill_rate || 0).toFixed(1)}%`);
    lines.push('');
  }

  // Region breakdown
  if (data.regions && data.regions.length > 0) {
    lines.push('# Revenue by Region');
    lines.push('Region,Revenue,Percentage');
    data.regions.forEach(r => {
      lines.push(`${csvEscape(r.region)},"$${Number(r.revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}",${r.pct}%`);
    });
    lines.push('');
  }

  // Rep performance
  if (data.reps && data.reps.length > 0) {
    lines.push('# Rep Performance');
    lines.push('Rep Name,Orders,Revenue,Avg Order Value');
    data.reps.forEach(r => {
      lines.push(`${csvEscape(r.rep_name)},${r.orders},"$${Number(r.revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}","$${Number(r.avg_order_value || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}"`);
    });
    lines.push('');
  }

  // Orders table
  if (orders.length > 0) {
    lines.push('# Orders');
    lines.push('Order ID,Account,Region,Total Value,Status,Order Date,Rep');
    orders.forEach(o => {
      lines.push([
        csvEscape(o.order_id),
        csvEscape(o.account_name),
        csvEscape(o.region),
        `"$${Number(o.total_value || 0).toFixed(2)}"`,
        csvEscape(o.status),
        o.order_date ? new Date(o.order_date).toISOString().split('T')[0] : '',
        csvEscape(o.rep_name || ''),
      ].join(','));
    });
  }

  fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');
  return outputPath;
}

function csvEscape(val) {
  if (val == null) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatReportType(type) {
  const labels = {
    sales_summary: 'Sales Summary',
    order_detail: 'Order Detail',
    regional_breakdown: 'Region Breakdown',
    rep_performance: 'Rep Performance',
  };
  return labels[type] || type;
}

function formatCurrency(val) {
  return '$' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function statusBadgeClass(status) {
  const map = {
    fulfilled: 'fulfilled',
    processing: 'processing',
    delayed: 'delayed',
    pending: 'pending',
    cancelled: 'cancelled',
  };
  return map[status] || 'pending';
}

function buildReportHTML(type, data) {
  const { orders = [], metrics = {}, regions = [], reps = [] } = data;
  const title = formatReportType(type);
  const period = data.period || 'N/A';

  // Metrics grid HTML
  const metricsHTML = `
    <div class="metrics">
      <div class="metric">
        <div class="metric-label">Total Revenue</div>
        <div class="metric-value">${formatCurrency(metrics.revenue)}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Total Orders</div>
        <div class="metric-value">${Number(metrics.orders || 0).toLocaleString()}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Avg Order Value</div>
        <div class="metric-value">${formatCurrency(metrics.avg_order_value)}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Fill Rate</div>
        <div class="metric-value">${Number(metrics.fill_rate || 0).toFixed(1)}%</div>
      </div>
    </div>
  `;

  // Region breakdown section
  let regionHTML = '';
  if (regions.length > 0) {
    regionHTML = `
      <div class="section">
        <h2>Revenue by Region</h2>
        <table>
          <thead>
            <tr>
              <th>Region</th>
              <th style="text-align:right;">Revenue</th>
              <th style="text-align:right;">Share</th>
            </tr>
          </thead>
          <tbody>
            ${regions.map(r => `
              <tr>
                <td>${escapeHTML(r.region)}</td>
                <td style="text-align:right;">${formatCurrency(r.revenue)}</td>
                <td style="text-align:right;">${Number(r.pct || 0).toFixed(1)}%</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // Rep performance section
  let repHTML = '';
  if (reps.length > 0) {
    repHTML = `
      <div class="section">
        <h2>Rep Performance</h2>
        <table>
          <thead>
            <tr>
              <th>Rep</th>
              <th style="text-align:right;">Orders</th>
              <th style="text-align:right;">Revenue</th>
              <th style="text-align:right;">Avg Order</th>
            </tr>
          </thead>
          <tbody>
            ${reps.map(r => `
              <tr>
                <td>${escapeHTML(r.rep_name)}</td>
                <td style="text-align:right;">${Number(r.orders || 0)}</td>
                <td style="text-align:right;">${formatCurrency(r.revenue)}</td>
                <td style="text-align:right;">${formatCurrency(r.avg_order_value)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // Orders table section
  let ordersHTML = '';
  if (orders.length > 0) {
    ordersHTML = `
      <div class="section">
        <h2>Orders</h2>
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Account</th>
              <th>Region</th>
              <th style="text-align:right;">Value</th>
              <th>Status</th>
              <th>Date</th>
              <th>Rep</th>
            </tr>
          </thead>
          <tbody>
            ${orders.map(o => `
              <tr>
                <td style="font-family:monospace;font-size:11px;">${escapeHTML(o.order_id)}</td>
                <td>${escapeHTML(o.account_name)}</td>
                <td>${escapeHTML(o.region)}</td>
                <td style="text-align:right;">${formatCurrency(o.total_value)}</td>
                <td><span class="badge ${statusBadgeClass(o.status)}">${escapeHTML(o.status)}</span></td>
                <td>${o.order_date ? new Date(o.order_date).toISOString().split('T')[0] : ''}</td>
                <td>${escapeHTML(o.rep_name || '')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1a1a1a; margin: 0; }
        .header { background: #185FA5; color: white; padding: 24px; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
        .header p { margin: 4px 0 0; opacity: 0.8; font-size: 13px; }
        .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; padding: 24px; }
        .metric { background: #f5f5f0; border-radius: 8px; padding: 16px; }
        .metric-label { font-size: 11px; color: #6B6966; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
        .metric-value { font-size: 22px; font-weight: 600; color: #1A1A1A; }
        .section { padding: 0 24px 24px; }
        .section h2 { font-size: 14px; font-weight: 600; color: #6B6966; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th { text-align: left; padding: 8px 12px; background: #f5f5f0; font-weight: 500; color: #6B6966; border-bottom: 2px solid #E8E6DF; }
        td { padding: 8px 12px; border-bottom: 1px solid #E8E6DF; }
        .badge { padding: 2px 8px; border-radius: 99px; font-size: 10px; font-weight: 500; display: inline-block; }
        .fulfilled { background: #EAF3DE; color: #27500A; }
        .delayed { background: #FCEBEB; color: #791F1F; }
        .processing { background: #FAEEDA; color: #633806; }
        .pending { background: #E6F1FB; color: #0C447C; }
        .cancelled { background: #F1EFE8; color: #444441; }
        .footer { padding: 16px 24px; border-top: 1px solid #E8E6DF; font-size: 11px; color: #9C9A94; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>DistroIQ — ${escapeHTML(title)}</h1>
        <p>Period: ${escapeHTML(period)} &middot; Generated: ${new Date().toLocaleString()}</p>
      </div>
      ${metricsHTML}
      ${regionHTML}
      ${repHTML}
      ${ordersHTML}
      <div class="footer">
        DistroIQ &middot; Report generated automatically &middot; ${new Date().toISOString().split('T')[0]}
      </div>
    </body>
    </html>
  `;
}

function escapeHTML(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { generatePDF, generateCSV, REPORTS_DIR };
