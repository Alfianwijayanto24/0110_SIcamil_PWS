const { Op } = require('sequelize');
const { db, Produk, Transaksi, DetailTransaksi, Pengguna } = require('../models');
const { HttpError } = require('../utils/http');
const { awalHari, tambahHari } = require('../utils/tanggal');

// commit otomatis bila sukses, rollback bila ada error
const withTx = fn => db.transaction(fn);

// gabungkan item dobel, urutkan id agar tidak deadlock
const mergeItems = items => {
  const m = new Map();
  items.forEach(i => m.set(Number(i.id_produk), (m.get(Number(i.id_produk)) || 0) + Number(i.jumlah)));
  return [...m].map(([id_produk, jumlah]) => ({ id_produk, jumlah })).sort((a, b) => a.id_produk - b.id_produk);
};

// kunci produk (SELECT ... FOR UPDATE) + cek stok, ambil snapshot harga dan hpp
async function lockProduk(t, items) {
  const out = [];
  for (const it of mergeItems(items)) {
    const p = await Produk.findByPk(it.id_produk, { transaction: t, lock: t.LOCK.UPDATE });
    if (!p) throw new HttpError(404, 'Produk dengan id ' + it.id_produk + ' tidak ditemukan');
    if (it.jumlah > p.stok) throw new HttpError(400, 'Stok ' + p.nama_produk + ' tidak mencukupi (tersisa ' + p.stok + ')');
    out.push({ id_produk: p.id_produk, nama_produk: p.nama_produk, jumlah: it.jumlah, harga_satuan: p.harga_jual, hpp_satuan: p.hpp_unit });
  }
  return out;
}

// di dalam transaction, query dijalankan berurutan (bukan paralel)
async function kurangiStok(t, lines) {
  for (const l of lines) await Produk.decrement('stok', { by: l.jumlah, where: { id_produk: l.id_produk }, transaction: t });
}
async function kembalikanStok(t, lines) {
  for (const l of lines) await Produk.increment('stok', { by: l.jumlah, where: { id_produk: l.id_produk }, transaction: t });
}

const total = lines => ({
  total_pendapatan: lines.reduce((s, l) => s + l.harga_satuan * l.jumlah, 0),
  total_hpp: lines.reduce((s, l) => s + l.hpp_satuan * l.jumlah, 0)
});

const simpanDetail = (t, id_transaksi, lines) => DetailTransaksi.bulkCreate(
  lines.map(l => ({
    id_transaksi, id_produk: l.id_produk, jumlah: l.jumlah,
    harga_satuan: l.harga_satuan, hpp_satuan: l.hpp_satuan, subtotal: l.harga_satuan * l.jumlah
  })), { transaction: t });

// REQ-LAP-1: tanggal, produk, jumlah, total
async function catatTransaksi(t, { id_pengguna, id_pesanan = null, jenis, lines }) {
  const jumlah = total(lines);
  const trx = await Transaksi.create({ id_pengguna, id_pesanan, jenis_transaksi: jenis, ...jumlah }, { transaction: t });
  await simpanDetail(t, trx.id_transaksi, lines);
  return { id_transaksi: trx.id_transaksi, ...jumlah };
}

// REQ-LAP-8 (cari tanggal/produk). Kasir tidak menerima total_hpp (bukan akses laba)
async function listTransaksi({ tanggal, dari, sampai, produk, jenis }, role) {
  const and = [];
  const valid = d => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(awalHari(d))) throw new HttpError(422, 'Format tanggal YYYY-MM-DD');
    return awalHari(d);
  };
  if (tanggal) and.push({ tanggal_transaksi: { [Op.gte]: valid(tanggal), [Op.lt]: tambahHari(valid(tanggal), 1) } });
  if (dari) and.push({ tanggal_transaksi: { [Op.gte]: valid(dari) } });
  if (sampai) and.push({ tanggal_transaksi: { [Op.lt]: tambahHari(valid(sampai), 1) } });
  if (jenis) and.push({ jenis_transaksi: String(jenis) });
  if (produk) {
    const cocok = db.escape(`%${produk}%`);
    and.push({ id_transaksi: { [Op.in]: db.literal(
      `(SELECT d.id_transaksi FROM detail_transaksi d JOIN produk p ON p.id_produk = d.id_produk WHERE p.nama_produk ILIKE ${cocok})`) } });
  }
  const rows = await Transaksi.findAll({
    where: { [Op.and]: and },
    include: [
      { model: Pengguna, attributes: ['nama'] },
      { model: DetailTransaksi, include: [{ model: Produk, attributes: ['nama_produk'] }] }
    ],
    order: [['tanggal_transaksi', 'DESC']],
    limit: 500
  });
  return rows.map(r => ({
    id_transaksi: r.id_transaksi,
    tanggal_transaksi: r.tanggal_transaksi,
    jenis_transaksi: r.jenis_transaksi,
    total_pendapatan: r.total_pendapatan,
    ...(role === 'admin' && { total_hpp: r.total_hpp }),
    dicatat_oleh: r.pengguna.nama,
    item: r.detail_transaksis.map(d => `${d.produk.nama_produk} x${d.jumlah}`).join(', ')
  }));
}

module.exports = { withTx, mergeItems, lockProduk, kurangiStok, kembalikanStok, total, simpanDetail, catatTransaksi, listTransaksi };
