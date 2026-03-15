require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { getConnection } = require('./db/snowflake');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const ordersRoutes = require('./routes/orders');
const reportsRoutes = require('./routes/reports');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/ai', aiRoutes);

// Global error handler
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, async () => {
  console.log(`DistroIQ API listening on port ${PORT}`);

  // Attempt Snowflake connection on startup
  try {
    await getConnection();
    console.log('Snowflake connection established successfully');
  } catch (err) {
    console.error('Failed to connect to Snowflake:', err.message);
    console.warn('Server running without Snowflake — placeholder data will be returned');
  }
});

module.exports = app;
