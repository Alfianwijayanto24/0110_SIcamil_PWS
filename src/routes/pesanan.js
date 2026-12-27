const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/pesanan');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.param('id', require('../middleware/id'));

router.post('/', authorize('pelanggan'), [
  body('nama_penerima').trim().notEmpty().withMessage('Nama wajib diisi'),
  body('no_whatsapp').matches(/^[0-9+]{8,20}$/).withMessage('Nomor WhatsApp tidak valid'),
  body('alamat_pengiriman').trim().notEmpty().withMessage('Alamat wajib diisi'),
  body('metode_pembayaran').isIn(['transfer', 'cod']).withMessage('Pilih Transfer Bank atau COD'),
  body('items').isArray({ min: 1 }).withMessage('Keranjang kosong'),
  body('items.*.id_produk').isInt({ min: 1 }).withMessage('Produk tidak valid'),
  body('items.*.jumlah').isInt({ min: 1 }).withMessage('Jumlah minimal 1')
], validate, c.create);
router.get('/', authorize('pelanggan', 'admin'), c.list);
router.get('/:id', authorize('pelanggan', 'admin'), c.detail);
router.patch('/:id/status', authorize('admin'), [
  body('status_pesanan').isIn(['baru', 'diproses', 'dikirim', 'selesai']).withMessage('Status pesanan tidak valid')
], validate, c.ubahStatus);
router.patch('/:id/pembayaran', authorize('admin'), [
  body('status_pembayaran').isIn(['menunggu_konfirmasi', 'terkonfirmasi']).withMessage('Status pembayaran tidak valid')
], validate, c.ubahPembayaran);
router.delete('/:id', authorize('admin'), c.remove);
module.exports = router;
