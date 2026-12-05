require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const eventsRouter = require('./routes/events');
const adminRouter = require('./routes/admin');
const { COOKIE_NAME, verifySessionToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Guard admin dashboard HTML before static serving
app.get(['/admin', '/admin.html'], (req, res) => {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!verifySessionToken(token)) {
    return res.redirect('/admin-login.html');
  }
  return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Healthcheck endpoint
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
  });
});

// API Routes
app.use('/api/events', eventsRouter);
app.use('/api/admin', adminRouter);

// API 404 handler
app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
});

// Clean page routes without .html extension if visited directly
app.get('/events/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'event.html'));
});

app.get('/admin/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'صيغة البيانات المرسلة غير صالحة.' });
  }
  return res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم.' });
});

async function startServer() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('خطأ: متغير البيئة MONGODB_URI مطلوب لتشغيل الخادم.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`Hader server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
