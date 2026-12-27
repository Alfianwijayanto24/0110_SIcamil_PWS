const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/users');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));
router.param('id', require('../middleware/id'));

const base = [
  body('nama').trim().notEmpty().withMessage('Nama wajib diisi'),
  body('email').trim().toLowerCase().isEmail().withMessage('Format email tidak valid'),
  body('no_hp').optional({ values: 'falsy' }).matches(/^[0-9+]{8,20}$/).withMessage('Nomor HP tidak valid'),
  body('role').isIn(['admin', 'kasir', 'pelanggan']).withMessage('Peran tidak valid'),
  body('status_aktif').optional().isInt({ min: 0, max: 1 }).withMessage('Status harus 0 atau 1')
];
const createRules = [...base, body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter')];
const updateRules = [...base, body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('Password minimal 6 karakter')];

router.get('/', c.list);
router.get('/:id', c.detail);
router.post('/', createRules, validate, c.create);
router.put('/:id', updateRules, validate, c.update);
router.delete('/:id', c.remove);
module.exports = router;
