const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/kalkulator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));
router.param('id_produk', require('../middleware/id'));

// REQ-KAL-5: semua input angka positif
const rules = [
  body('bahan').isArray({ min: 1 }).withMessage('Isi minimal satu bahan'),
  body('bahan.*.nama_bahan').trim().notEmpty().withMessage('Nama bahan wajib diisi'),
  body('bahan.*.biaya_bahan').isFloat({ gt: 0 }).withMessage('Biaya bahan harus angka positif'),
  body('biaya_tenaga_kemasan').isFloat({ gt: 0 }).withMessage('Biaya tenaga/kemasan harus angka positif'),
  body('biaya_tetap').isFloat({ gt: 0 }).withMessage('Biaya tetap harus angka positif'),
  body('jumlah_produksi').isInt({ gt: 0 }).withMessage('Jumlah produksi harus bilangan bulat positif'),
  body('target_margin').isFloat({ gt: 0 }).withMessage('Margin harus angka positif'),
  body('target_penjualan').optional({ values: 'falsy' }).isInt({ gt: 0 }).withMessage('Target penjualan harus bilangan bulat positif')
];

router.post('/hitung', rules, validate, c.pratinjau);
router.post('/:id_produk', rules, validate, c.simpan);
router.get('/', c.list);
router.get('/:id_produk', c.detail);
router.delete('/:id_produk', c.remove);
module.exports = router;
