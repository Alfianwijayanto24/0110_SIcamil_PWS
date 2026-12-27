const { QueryTypes } = require('sequelize');
const { db } = require('../models');
const svc = require('../services/transaksi');
const { ok, wrap } = require('../utils/http');
const { awalHari, tambahHari, hariIni, bulanDepan } = require('../utils/tanggal');

const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
// SQL mentah dipakai untuk agregasi, nilai selalu lewat replacements (aman dari SQL injection)
const select = (sql, replacements) => db.query(sql, { replacements, type: QueryTypes.SELECT });
const WIB = "tanggal_transaksi AT TIME ZONE 'Asia/Jakarta'";

// periode=harian&tanggal=YYYY-MM-DD atau periode=bulanan&bulan=YYYY-MM
exports.ringkasan = wrap(async (req, res) => {
  const bulanan = req.query.periode === 'bulanan';
  const mulai = bulanan ? (req.query.bulan || hariIni().slice(0, 7)) + '-01' : (req.query.tanggal || hariIni()).slice(0, 10);
  const dari = awalHari(mulai);
  const hingga = bulanan ? awalHari(bulanDepan(mulai.slice(0, 7))) : tambahHari(dari, 1);
  const batas = 't.tanggal_transaksi >= :dari AND t.tanggal_transaksi < :hingga';

  const [s] = await select(
    `SELECT COUNT(*)::int AS jumlah_transaksi, COALESCE(SUM(total_pendapatan), 0) AS total_penjualan, COALESCE(SUM(total_hpp), 0) AS total_biaya FROM transaksi t WHERE ${batas}`, { dari, hingga });
  const terlaris = await select(
    `SELECT p.nama_produk, SUM(d.jumlah)::int AS terjual FROM detail_transaksi d JOIN transaksi t ON t.id_transaksi = d.id_transaksi JOIN produk p ON p.id_produk = d.id_produk WHERE ${batas} GROUP BY p.id_produk, p.nama_produk ORDER BY terjual DESC LIMIT 5`, { dari, hingga });
  const akhir = tambahHari(hingga, -1);
  const sampai = new Date(akhir.getTime() + 7 * 3600000).toISOString().slice(0, 10);
  const daftar = await svc.listTransaksi(bulanan ? { dari: mulai, sampai } : { tanggal: mulai }, 'admin');

  ok(res, {
    periode: bulanan ? 'bulanan' : 'harian', mulai,
    jumlah_transaksi: s.jumlah_transaksi,
    total_penjualan: r2(s.total_penjualan),
    total_biaya: r2(s.total_biaya),
    laba_bersih: r2(s.total_penjualan - s.total_biaya), // REQ-LAP-4: pendapatan - total HPP
    produk_terlaris: terlaris,
    daftar
  });
});

// REQ-LAP-5: data grafik. mode=harian&bulan=YYYY-MM atau mode=bulanan&tahun=YYYY
exports.tren = wrap(async (req, res) => {
  const bulanan = req.query.mode === 'bulanan';
  let dari, hingga;
  if (bulanan) {
    const tahun = Number(req.query.tahun || hariIni().slice(0, 4));
    dari = awalHari(tahun + '-01-01');
    hingga = awalHari((tahun + 1) + '-01-01');
  } else {
    const bulan = req.query.bulan || hariIni().slice(0, 7);
    dari = awalHari(bulan + '-01');
    hingga = awalHari(bulanDepan(bulan));
  }
  const format = bulanan ? 'YYYY-MM' : 'YYYY-MM-DD';
  const rows = await select(
    `SELECT to_char(${WIB}, '${format}') AS label, SUM(total_pendapatan) AS pendapatan, SUM(total_pendapatan - total_hpp) AS laba FROM transaksi WHERE tanggal_transaksi >= :dari AND tanggal_transaksi < :hingga GROUP BY 1 ORDER BY 1`, { dari, hingga });
  ok(res, rows.map(r => ({ label: r.label, pendapatan: r2(r.pendapatan), laba: r2(r.laba) })));
});
