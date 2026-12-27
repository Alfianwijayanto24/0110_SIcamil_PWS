// semua batas tanggal dihitung dalam WIB (UTC+7)
const awalHari = tgl => new Date(tgl + 'T00:00:00+07:00');
const tambahHari = (date, n) => new Date(date.getTime() + n * 86400000);
const hariIni = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
// bulan = 'YYYY-MM', hasil = tanggal 1 bulan berikutnya
const bulanDepan = bulan => {
  const [y, m] = bulan.split('-').map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
};
module.exports = { awalHari, tambahHari, hariIni, bulanDepan };
