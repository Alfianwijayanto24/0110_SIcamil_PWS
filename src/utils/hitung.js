const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

function hitung(i) {
  const totalBahan = i.bahan.reduce((s, b) => s + Number(b.biaya_bahan), 0);
  const hpp = (totalBahan + Number(i.biaya_tenaga_kemasan)) / Number(i.jumlah_produksi); // REQ-KAL-1
  const harga = hpp * (1 + Number(i.target_margin) / 100);                                // REQ-KAL-2 (margin dalam persen)
  // REQ-KAL-3: biaya variabel per unit = HPP per unit (bahan + tenaga + kemasan)
  const bepUnit = Math.ceil(Number(i.biaya_tetap) / (harga - hpp) - 1e-9);
  const hasil = {
    total_biaya_bahan: r2(totalBahan),
    hpp_per_unit: r2(hpp),
    harga_jual_saran: r2(harga),
    bep_unit: bepUnit,
    bep_rupiah: r2(bepUnit * harga)
  };
  if (i.target_penjualan) {
    hasil.proyeksi_laba_bulanan = r2(Number(i.target_penjualan) * (harga - hpp) - Number(i.biaya_tetap)); // REQ-KAL-6
  }
  return hasil;
}
module.exports = { hitung };