const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/produk');
const upload = require('../middleware/upload');
const sanitize = require('../middleware/sanitize');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.param('id', require('../middleware/id'));

const rules = [
  body('nama_produk').trim().notEmpty().withMessage('Nama produk wajib diisi'),
  body('harga_jual').isFloat({ min: 0 }).withMessage('Harga harus angka 0 atau lebih'),
  body('stok').isInt({ min: 0 }).withMessage('Stok harus bilangan bulat 0 atau lebih'),
  body('stok_minimum').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Stok minimum tidak valid')
];
// sanitize dijalankan lagi karena body multipart baru terbaca setelah multer
const form = [authorize('admin'), upload.single('foto'), sanitize, rules, validate];

router.get('/', c.list);
router.get('/stok-rendah', authorize('admin', 'kasir'), c.stokRendah); // harus sebelum /:id
router.get('/:id', c.detail);
router.post('/', form, c.create);
router.put('/:id', form, c.update);
router.delete('/:id', authorize('admin'), c.remove);
module.exports = router;
