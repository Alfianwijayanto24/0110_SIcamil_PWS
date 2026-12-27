const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/promosi');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));
router.param('id', require('../middleware/id'));

const STATUS = ['draf', 'terjadwal', 'terposting'];
const rules = [
  body('judul_konten').trim().notEmpty().withMessage('Judul wajib diisi').isLength({ max: 150 }).withMessage('Judul maksimal 150 karakter'),
  body('platform').isIn(['Instagram', 'TikTok']).withMessage('Pilih Instagram atau TikTok'),
  body('tanggal_posting').isISO8601({ strict: true }).withMessage('Tanggal posting tidak valid (YYYY-MM-DD)'),
  body('target_audiens').optional({ values: 'falsy' }).isLength({ max: 100 }).withMessage('Target audiens maksimal 100 karakter'),
  body('status_konten').optional().isIn(STATUS).withMessage('Status tidak valid')
];

router.get('/template', c.template); // harus sebelum /:id
router.get('/', c.list);
router.get('/:id', c.detail);
router.post('/', rules, validate, c.create);
router.put('/:id', rules, validate, c.update);
router.patch('/:id/status', [body('status_konten').isIn(STATUS)], validate, c.ubahStatus);
router.delete('/:id', c.remove);
module.exports = router;
