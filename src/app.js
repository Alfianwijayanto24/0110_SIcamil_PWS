require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const sanitize = require('./middleware/sanitize');

const app = express();
app.set('trust proxy', 1); // agar rate limit membaca IP asli di Vercel
app.use('/api-docs', require('./routes/docs')); // dipasang sebelum helmet karena memuat Swagger UI dari CDN
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(sanitize);
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'SiCamil API hidup' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }), require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/produk', require('./routes/produk'));
app.use('/api/pesanan', require('./routes/pesanan'));
app.use('/api/transaksi', require('./routes/transaksi'));
app.use('/api/laporan', require('./routes/laporan'));
app.use('/api/kalkulator', require('./routes/kalkulator'));
app.use('/api/promosi', require('./routes/promosi'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' }));
app.use(require('./middleware/error'));
module.exports = app;
