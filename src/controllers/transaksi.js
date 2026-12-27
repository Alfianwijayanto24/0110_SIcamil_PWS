const { Op, col } = require('sequelize');
const { Produk, Transaksi, DetailTransaksi } = require('../models');
const svc = require('../services/transaksi');
const { HttpError, ok, wrap } = require('../utils/http');

const peringatan = ids => Produk.findAll({
  attributes: ['id_produk', 'nama_produk', 'stok', 'stok_minimum'],
  where: { id_produk: ids, stok: { [Op.lte]: col('stok_minimum') } }
});

// ambil transaksi langsung dan kunci barisnya
const kunciLangsung = async (t, id, pesanOnline) => {
  const trx = await Transaksi.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
  if (!trx) throw new HttpError(404, 'Transaksi tidak ditemukan');
  if (trx.jenis_transaksi !== 'langsung') throw new HttpError(400, pesanOnline);
  return trx;
};

// REQ-LAP-8: cari tanggal / produk (admin dan kasir)
exports.list = wrap(async (req, res) => ok(res, await svc.listTransaksi(req.query, req.user.role)));

exports.detail = wrap(async (req, res) => {
  const trx = await Transaksi.findByPk(req.params.id, { include: { model: DetailTransaksi, include: Produk } });
  if (!trx) throw new HttpError(404, 'Transaksi tidak ditemukan');
  const { detail_transaksis, ...data } = trx.toJSON();
  const items = trx.detail_transaksis.map(d => ({
    id_produk: d.id_produk, nama_produk: d.produk.nama_produk, jumlah: d.jumlah, harga_satuan: d.harga_satuan, subtotal: d.subtotal
  }));
  if (req.user.role !== 'admin') delete data.total_hpp;
  ok(res, { ...data, items });
});

// REQ-LAP-1 + REQ-LAP-2 + REQ-LAP-7 (peringatan stok dikembalikan di respons)
exports.create = wrap(async (req, res) => {
  const { ids, ...data } = await svc.withTx(async t => {
    const lines = await svc.lockProduk(t, req.body.items);
    const trx = await svc.catatTransaksi(t, { id_pengguna: req.user.id, jenis: 'langsung', lines });
    await svc.kurangiStok(t, lines);
    return { ...trx, ids: lines.map(l => l.id_produk) };
  });
  if (req.user.role !== 'admin') delete data.total_hpp;
  ok(res, { ...data, peringatan_stok: await peringatan(ids) }, 'Transaksi tersimpan', 201);
});

// REQ-LAP-8: ubah transaksi. Stok lama dikembalikan lalu dihitung ulang
exports.update = wrap(async (req, res) => {
  await svc.withTx(async t => {
    const trx = await kunciLangsung(t, req.params.id, 'Transaksi online diubah lewat status pesanan');
    const where = { id_transaksi: trx.id_transaksi };
    await svc.kembalikanStok(t, await DetailTransaksi.findAll({ where, transaction: t }));
    await DetailTransaksi.destroy({ where, transaction: t });
    const lines = await svc.lockProduk(t, req.body.items);
    await trx.update(svc.total(lines), { transaction: t });
    await svc.simpanDetail(t, trx.id_transaksi, lines);
    await svc.kurangiStok(t, lines);
  });
  ok(res, null, 'Transaksi diperbarui');
});

exports.remove = wrap(async (req, res) => {
  await svc.withTx(async t => {
    const trx = await kunciLangsung(t, req.params.id, 'Transaksi online: ubah status pembayaran pesanannya');
    await svc.kembalikanStok(t, await DetailTransaksi.findAll({ where: { id_transaksi: trx.id_transaksi }, transaction: t }));
    await trx.destroy({ transaction: t });
  });
  ok(res, null, 'Transaksi dihapus');
});
