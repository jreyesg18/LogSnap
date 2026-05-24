require('dotenv').config();
const express      = require('express');
const cookieParser = require('cookie-parser');
const path         = require('path');

const authRoutes      = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const publicRoutes    = require('./routes/public');
const apiRoutes       = require('./routes/api');

const app = express();

// ─── View Engine ──────────────────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/',          authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/changelog', publicRoutes);
app.use('/api',       apiRoutes);

// ─── Root redirect ────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  const token = req.cookies.token;
  if (token) return res.redirect('/dashboard');
  res.redirect('/login');
});

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('error', { title: '404', message: 'Page not found', code: 404 });
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: '500',
    message: 'Something went wrong on our end.',
    code: 500,
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 LogSnap running at http://localhost:${PORT}\n`);
});
