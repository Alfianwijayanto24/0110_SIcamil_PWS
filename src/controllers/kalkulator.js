const { Op } = require('sequelize');
const { Bahan, Produk } = require('../models');
const { withTx } = require('../services/transaksi');
const { hitung } = require('../utils/hitung');
const { HttpError, ok, wrap } = require('../utils/http');

async function muat(id_produk, target) {
  const rows = await Bahan.findAll({ where: { id_produk }, order: [['id_bahan', 'ASC']] });
  if (!rows.length) return null;
  const f = rows[0];
  const input = {
    bahan: rows.map(r => ({ id_bahan: r.id_bahan, nama_bahan: r.nama_bahan, biaya_bahan: r.biaya_bahan })),
    biaya_tenaga_kemasan: f.biaya_tenaga_kemasan, biaya_tetap: f.biaya_tetap,
    jumlah_produksi: f.jumlah_produksi, target_margin: f.target_margin, target_penjualan: target
  };
  return { id_produk: Number(id_produk), ...input, hasil: hitung(input) };
}

// pratinjau tanpa menyimpan
exports.pratinjau = wrap(async (req, res) => ok(res, hitung(req.body)));

// REQ-KAL-4: simpan / timpa per produk. harga_jual hanya diubah bila diminta
exports.simpan = wrap(async (req, res) => {
  const b = req.body;
  const id_produk = req.params.id_produk;
  const hasil = hitung(b);
  await withTx(async t => {
    const p = await Produk.findByPk(id_produk, { transaction: t, lock: t.LOCK.UPDATE });
    if (!p) throw new HttpError(404, 'Produk tidak ditemukan');
    await Bahan.destroy({ where: { id_produk }, transaction: t });
    await Bahan.bulkCreate(b.bahan.map(x => ({
      id_produk, nama_bahan: x.nama_bahan, biaya_bahan: x.biaya_bahan,
      biaya_tenaga_kemasan: b.biaya_tenaga_kemasan, biaya_tetap: b.biaya_tetap,
      jumlah_produksi: b.jumlah_produksi, target_margin: b.target_margin, nilai_bep_unit: hasil.bep_unit
    })), { transaction: t });
    const data = { hpp_unit: hasil.hpp_per_unit };
    if (b.terapkan_harga === true) data.harga_jual = hasil.harga_jual_saran;
    await p.update(data, { transaction: t });
  });
  ok(res, hasil, 'Perhitungan disimpan', 201);
});

// REQ-KAL-7: lihat + cari berdasarkan nama produk
exports.list = wrap(async (req, res) => {
  const produk = await Produk.findAll({
    attributes: ['id_produk', 'nama_produk'],
    where: { nama_produk: { [Op.iLike]: `%${req.query.q || ''}%` } },
    include: { model: Bahan, attributes: [], required: true },
    order: [['nama_produk', 'ASC']]
  });
  const out = [];
  for (const p of produk) out.push({ nama_produk: p.nama_produk, ...(await muat(p.id_produk)) });
  ok(res, out);
});

exports.detail = wrap(async (req, res) => {
  const d = await muat(req.params.id_produk, req.query.target_penjualan);
  if (!d) throw new HttpError(404, 'Belum ada perhitungan untuk produk ini');
  ok(res, d);
});

exports.remove = wrap(async (req, res) => {
  const n = await Bahan.destroy({ where: { id_produk: req.params.id_produk } });
  if (!n) throw new HttpError(404, 'Perhitungan tidak ditemukan');
  ok(res, null, 'Perhitungan dihapus');
});
