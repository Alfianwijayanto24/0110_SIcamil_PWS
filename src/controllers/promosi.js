const { Op } = require('sequelize');
const { KontenPromosi } = require('../models');
const { HttpError, ok, wrap } = require('../utils/http');
const { bulanDepan } = require('../utils/tanggal');

// REQ-PRO-3: template caption
const TEMPLATE = [
  { nama: 'Produk Baru', teks: 'Camilan baru dari SiCamil sudah hadir! Rasa [varian] renyah dan gurih. Pesan lewat aplikasi, stok terbatas. #SiCamil #CamilanRumahan' },
  { nama: 'Promo Terbatas', teks: 'Promo [nama promo]! Beli [produk] hanya Rp[harga] sampai [tanggal]. Yuk, checkout sekarang di aplikasi SiCamil.' },
  { nama: 'Di Balik Layar', teks: 'Proses bikin [produk] dari bahan pilihan, digoreng fresh setiap hari. Ada yang mau coba? #SiCamil' },
  { nama: 'Testimoni', teks: 'Kata [nama pelanggan]: [kutipan testimoni]. Terima kasih sudah jajan di SiCamil!' }
];

const tidakAda = () => new HttpError(404, 'Konten tidak ditemukan');
const isian = b => ({
  judul_konten: b.judul_konten, caption: b.caption || null, platform: b.platform,
  target_audiens: b.target_audiens || null, tanggal_posting: b.tanggal_posting.slice(0, 10), status_konten: b.status_konten || 'draf'
});
const ubah = async (id, data) => {
  const [n] = await KontenPromosi.update(data, { where: { id_konten: id } });
  if (!n) throw tidakAda();
};

exports.template = (req, res) => ok(res, TEMPLATE);

// REQ-PRO-2 (bulan=YYYY-MM untuk kalender) + REQ-PRO-5 (cari judul/platform)
exports.list = wrap(async (req, res) => {
  const { q, bulan } = req.query;
  const where = {};
  if (q) where[Op.or] = ['judul_konten', 'platform'].map(k => ({ [k]: { [Op.iLike]: `%${q}%` } }));
  if (bulan) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan)) throw new HttpError(422, 'Format bulan YYYY-MM');
    where.tanggal_posting = { [Op.gte]: bulan + '-01', [Op.lt]: bulanDepan(bulan) };
  }
  ok(res, await KontenPromosi.findAll({ where, order: [['tanggal_posting', 'ASC'], ['id_konten', 'ASC']] }));
});

exports.detail = wrap(async (req, res) => {
  const k = await KontenPromosi.findByPk(req.params.id);
  if (!k) throw tidakAda();
  ok(res, k);
});

// REQ-PRO-1 + REQ-PRO-4
exports.create = wrap(async (req, res) => {
  const k = await KontenPromosi.create({ id_pengguna: req.user.id, ...isian(req.body) });
  ok(res, { id_konten: k.id_konten }, 'Konten disimpan', 201);
});

exports.update = wrap(async (req, res) => {
  await ubah(req.params.id, isian(req.body));
  ok(res, null, 'Konten diperbarui');
});

exports.ubahStatus = wrap(async (req, res) => {
  await ubah(req.params.id, { status_konten: req.body.status_konten });
  ok(res, null, 'Status konten diperbarui');
});

exports.remove = wrap(async (req, res) => {
  const n = await KontenPromosi.destroy({ where: { id_konten: req.params.id } });
  if (!n) throw tidakAda();
  ok(res, null, 'Konten dihapus');
});
