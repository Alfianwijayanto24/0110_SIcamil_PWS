const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/transaksi');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin', 'kasir'));
router.param('id', require('../middleware/id'));

const itemRules = [
  body('items').isArray({ min: 1 }).withMessage('Pilih minimal satu produk'),
  body('items.*.id_produk').isInt({ min: 1 }).withMessage('Produk tidak valid'),
  body('items.*.jumlah').isInt({ min: 1 }).withMessage('Jumlah minimal 1')
];

router.get('/', c.list);
router.get('/:id', c.detail);
router.post('/', itemRules, validate, c.create);
router.put('/:id', authorize('admin'), itemRules, validate, c.update);
router.delete('/:id', authorize('admin'), c.remove);
module.exports = router;
