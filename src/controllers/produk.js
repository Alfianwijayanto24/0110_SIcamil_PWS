const { Op, col } = require('sequelize');
const { Produk } = require('../models');
const { simpanFoto, hapusFoto } = require('../services/storage');
const { HttpError, ok, wrap } = require('../utils/http');

// hpp_unit hanya boleh dilihat admin
const opsi = user => user.role === 'admin' ? {} : { attributes: ['id_produk', 'nama_produk', 'deskripsi', 'harga_jual', 'stok', 'foto_url'] };
const isian = ({ nama_produk, deskripsi, harga_jual, stok, stok_minimum }) =>
  ({ nama_produk, deskripsi: deskripsi || null, harga_jual, stok, stok_minimum: stok_minimum || 0 });
const cari = async (id, options) => {
  const p = await Produk.findByPk(id, options);
  if (!p) throw new HttpError(404, 'Produk tidak ditemukan');
  return p;
};

// REQ-KAT-1 + REQ-KAT-2 (cari nama)
exports.list = wrap(async (req, res) => {
  const where = req.query.q ? { nama_produk: { [Op.iLike]: `%${req.query.q}%` } } : {};
  ok(res, await Produk.findAll({ ...opsi(req.user), where, order: [['nama_produk', 'ASC']] }));
});

// REQ-LAP-7: daftar produk di bawah batas minimum
exports.stokRendah = wrap(async (req, res) => {
  ok(res, await Produk.findAll({
    attributes: ['id_produk', 'nama_produk', 'stok', 'stok_minimum'],
    where: { stok: { [Op.lte]: col('stok_minimum') } },
    order: [['stok', 'ASC']]
  }));
});

exports.detail = wrap(async (req, res) => ok(res, await cari(req.params.id, opsi(req.user))));

// REQ-KAT-6 (multipart: field foto + field teks)
exports.create = wrap(async (req, res) => {
  const foto_url = req.file ? await simpanFoto(req.file) : null;
  const p = await Produk.create({ ...isian(req.body), foto_url });
  ok(res, { id_produk: p.id_produk }, 'Produk ditambahkan', 201);
});

exports.update = wrap(async (req, res) => {
  const p = await cari(req.params.id);
  const lama = p.foto_url;
  const foto_url = req.file ? await simpanFoto(req.file) : lama;
  await p.update({ ...isian(req.body), foto_url });
  if (req.file) await hapusFoto(lama);
  ok(res, null, 'Produk diperbarui');
});

exports.remove = wrap(async (req, res) => {
  const p = await cari(req.params.id);
  await p.destroy();
  await hapusFoto(p.foto_url);
  ok(res, null, 'Produk dihapus');
});
