const router = require('express').Router();
const { query } = require('express-validator');
const c = require('../controllers/laporan');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));
const rules = [
  query('tanggal').optional().isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('Format tanggal YYYY-MM-DD'),
  query('bulan').optional().matches(/^[0-9]{4}-(0[1-9]|1[0-2])$/).withMessage('Format bulan YYYY-MM'),
  query('tahun').optional().isInt({ min: 2000, max: 2100 })
];
router.get('/ringkasan', rules, validate, c.ringkasan);
router.get('/tren', rules, validate, c.tren);
module.exports = router;
