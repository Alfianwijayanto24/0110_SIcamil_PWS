const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/auth');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

router.post('/register', [
  body('nama').trim().notEmpty().withMessage('Nama wajib diisi'),
  body('email').trim().toLowerCase().isEmail().withMessage('Format email tidak valid'),
  body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('no_hp').optional({ values: 'falsy' }).matches(/^[0-9+]{8,20}$/).withMessage('Nomor HP tidak valid')
], validate, c.register);

router.post('/login', [
  body('email').trim().toLowerCase().isEmail().withMessage('Format email tidak valid'),
  body('password').notEmpty().withMessage('Password wajib diisi')
], validate, c.login);

router.post('/refresh', [body('refresh_token').isString().notEmpty()], validate, c.refresh);
router.post('/logout', c.logout);
router.get('/me', authenticate, c.me);
module.exports = router;
