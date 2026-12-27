const { Op } = require('sequelize');
const { Pesanan, DetailPesanan, Produk, Transaksi } = require('../models');
const svc = require('../services/transaksi');
const { HttpError, ok, wrap } = require('../utils/http');

const nomor = id => 'SC-' + String(id).padStart(6, '0');
const tidakAda = () => new HttpError(404, 'Pesanan tidak ditemukan');

// REQ-KAT-4 (hanya pelanggan login) + REQ-KAT-5 (stok)
exports.create = wrap(async (req, res) => {
  const b = req.body;
  const hasil = await svc.withTx(async t => {
    const lines = await svc.lockProduk(t, b.items);
    const total_harga = lines.reduce((s, l) => s + l.harga_satuan * l.jumlah, 0);
    const ps = await Pesanan.create({
      id_pengguna: req.user.id, nama_penerima: b.nama_penerima, no_whatsapp: b.no_whatsapp,
      alamat_pengiriman: b.alamat_pengiriman, metode_pembayaran: b.metode_pembayaran, total_harga
    }, { transaction: t });
    await DetailPesanan.bulkCreate(
      lines.map(l => ({ id_pesanan: ps.id_pesanan, id_produk: l.id_produk, jumlah: l.jumlah, subtotal: l.harga_satuan * l.jumlah })),
      { transaction: t });
    await svc.kurangiStok(t, lines);
    return { id_pesanan: ps.id_pesanan, total_harga };
  });
  const no = nomor(hasil.id_pesanan);
  const instruksi = b.metode_pembayaran === 'transfer'
    ? 'Transfer ke ' + process.env.INFO_REKENING + ' sejumlah Rp' + hasil.total_harga + ', lalu kirim bukti via WhatsApp.'
    : 'Siapkan uang tunai Rp' + hasil.total_harga + ' saat pesanan diterima.';
  const wa = 'https://wa.me/' + process.env.OWNER_WA + '?text=' + encodeURIComponent('Halo, saya ' + b.nama_penerima + '. Pesanan ' + no + ' total Rp' + hasil.total_harga + ' (' + b.metode_pembayaran + ').');
  ok(res, { ...hasil, nomor_pesanan: no, status_pembayaran: 'menunggu_konfirmasi', instruksi_pembayaran: instruksi, wa_link: wa }, 'Pesanan dibuat', 201);
});

// pelanggan = milik sendiri, admin = semua. Bisa cari (?q=) dan saring (?status=)
exports.list = wrap(async (req, res) => {
  const { q, status } = req.query;
  const where = {};
  if (req.user.role !== 'admin') where.id_pengguna = req.user.id;
  if (status) where.status_pesanan = String(status);
  if (q) where[Op.or] = ['nama_penerima', 'no_whatsapp', 'alamat_pengiriman'].map(k => ({ [k]: { [Op.iLike]: `%${q}%` } }));
  const rows = await Pesanan.findAll({ where, order: [['tanggal_pesanan', 'DESC']] });
  ok(res, rows.map(r => ({ ...r.toJSON(), nomor_pesanan: nomor(r.id_pesanan) })));
});

exports.detail = wrap(async (req, res) => {
  const ps = await Pesanan.findByPk(req.params.id, { include: { model: DetailPesanan, include: Produk } });
  if (!ps || (req.user.role !== 'admin' && ps.id_pengguna !== req.user.id)) throw tidakAda();
  const { detail_pesanans, ...data } = ps.toJSON();
  const items = ps.detail_pesanans.map(d => ({ id_produk: d.id_produk, nama_produk: d.produk.nama_produk, jumlah: d.jumlah, subtotal: d.subtotal }));
  ok(res, { ...data, nomor_pesanan: nomor(ps.id_pesanan), items });
});

// REQ-KAT-7: status pesanan
exports.ubahStatus = wrap(async (req, res) => {
  const [n] = await Pesanan.update({ status_pesanan: req.body.status_pesanan }, { where: { id_pesanan: req.params.id } });
  if (!n) throw tidakAda();
  ok(res, null, 'Status pesanan diperbarui');
});

// REQ-KAT-7: konfirmasi pembayaran. Terkonfirmasi -> transaksi online masuk laporan
exports.ubahPembayaran = wrap(async (req, res) => {
  const status = req.body.status_pembayaran;
  await svc.withTx(async t => {
    const ps = await Pesanan.findByPk(req.params.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!ps) throw tidakAda();
    await ps.update({ status_pembayaran: status }, { transaction: t });
    const ada = await Transaksi.findOne({ where: { id_pesanan: ps.id_pesanan }, transaction: t });
    if (status === 'terkonfirmasi' && !ada) {
      const detail = await DetailPesanan.findAll({ where: { id_pesanan: ps.id_pesanan }, include: Produk, transaction: t });
      const lines = detail.map(d => ({ id_produk: d.id_produk, jumlah: d.jumlah, harga_satuan: d.subtotal / d.jumlah, hpp_satuan: d.produk.hpp_unit }));
      await svc.catatTransaksi(t, { id_pengguna: req.user.id, id_pesanan: ps.id_pesanan, jenis: 'online', lines });
    }
    if (status === 'menunggu_konfirmasi' && ada) await ada.destroy({ transaction: t });
  });
  ok(res, null, 'Status pembayaran diperbarui');
});

// batalkan pesanan yang belum dibayar, stok dikembalikan
exports.remove = wrap(async (req, res) => {
  await svc.withTx(async t => {
    const ps = await Pesanan.findByPk(req.params.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!ps) throw tidakAda();
    if (ps.status_pembayaran === 'terkonfirmasi') throw new HttpError(400, 'Pesanan yang sudah dibayar tidak bisa dihapus');
    const detail = await DetailPesanan.findAll({ where: { id_pesanan: ps.id_pesanan }, transaction: t });
    await svc.kembalikanStok(t, detail);
    await ps.destroy({ transaction: t });
  });
  ok(res, null, 'Pesanan dihapus');
});
