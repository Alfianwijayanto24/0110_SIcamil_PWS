const { DataTypes: T } = require('sequelize');
const db = require('../config/db');

// dibuat lewat fungsi karena Sequelize mengubah objek atribut (tidak boleh dipakai bersama)
const pk = () => ({ type: T.INTEGER, primaryKey: true, autoIncrement: true });
const wajib = type => ({ type, allowNull: false });
const fk = () => wajib(T.INTEGER);
// PostgreSQL mengirim DECIMAL sebagai string, getter ini mengubahnya jadi angka
const uang = name => ({
  type: T.DECIMAL(14, 2), allowNull: false, defaultValue: 0,
  get() { const v = this.getDataValue(name); return v == null ? v : Number(v); }
});

const Pengguna = db.define('pengguna', {
  id_pengguna: pk(),
  nama: wajib(T.STRING(100)),
  email: { ...wajib(T.STRING(150)), unique: true },
  password_hash: wajib(T.STRING),
  no_hp: T.STRING(20),
  role: { ...wajib(T.STRING(20)), defaultValue: 'pelanggan', validate: { isIn: [['admin', 'kasir', 'pelanggan']] } },
  status_aktif: { ...wajib(T.SMALLINT), defaultValue: 1 }
});

const RefreshToken = db.define('refresh_token', {
  id_token: pk(),
  id_pengguna: fk(),
  token_hash: { ...wajib(T.STRING(64)), unique: true },
  expires_at: wajib(T.DATE)
});

const Produk = db.define('produk', {
  id_produk: pk(),
  nama_produk: wajib(T.STRING(150)),
  deskripsi: T.TEXT,
  harga_jual: uang('harga_jual'),
  hpp_unit: uang('hpp_unit'),
  stok: { ...wajib(T.INTEGER), defaultValue: 0 },
  stok_minimum: { ...wajib(T.INTEGER), defaultValue: 0 },
  foto_url: T.STRING(500)
});

const Bahan = db.define('bahan', {
  id_bahan: pk(),
  id_produk: fk(),
  nama_bahan: wajib(T.STRING(150)),
  biaya_bahan: uang('biaya_bahan'),
  biaya_tenaga_kemasan: uang('biaya_tenaga_kemasan'),
  biaya_tetap: uang('biaya_tetap'),
  jumlah_produksi: wajib(T.INTEGER),
  target_margin: uang('target_margin'),
  nilai_bep_unit: wajib(T.INTEGER)
});

const Pesanan = db.define('pesanan', {
  id_pesanan: pk(),
  id_pengguna: fk(),
  tanggal_pesanan: { ...wajib(T.DATE), defaultValue: T.NOW },
  nama_penerima: wajib(T.STRING(100)),
  no_whatsapp: wajib(T.STRING(20)),
  alamat_pengiriman: wajib(T.TEXT),
  metode_pembayaran: wajib(T.STRING(20)),
  total_harga: uang('total_harga'),
  status_pembayaran: { ...wajib(T.STRING(30)), defaultValue: 'menunggu_konfirmasi' },
  status_pesanan: { ...wajib(T.STRING(20)), defaultValue: 'baru' }
});

const DetailPesanan = db.define('detail_pesanan', {
  id_detail: pk(),
  id_pesanan: fk(),
  id_produk: fk(),
  jumlah: wajib(T.INTEGER),
  subtotal: uang('subtotal')
});

const Transaksi = db.define('transaksi', {
  id_transaksi: pk(),
  id_pengguna: fk(),
  id_pesanan: { type: T.INTEGER, unique: true },
  tanggal_transaksi: { ...wajib(T.DATE), defaultValue: T.NOW },
  jenis_transaksi: wajib(T.STRING(20)),
  total_pendapatan: uang('total_pendapatan'),
  total_hpp: uang('total_hpp')
});

const DetailTransaksi = db.define('detail_transaksi', {
  id_detail: pk(),
  id_transaksi: fk(),
  id_produk: fk(),
  jumlah: wajib(T.INTEGER),
  harga_satuan: uang('harga_satuan'),
  hpp_satuan: uang('hpp_satuan'),
  subtotal: uang('subtotal')
});

const KontenPromosi = db.define('konten_promosi', {
  id_konten: pk(),
  id_pengguna: fk(),
  judul_konten: wajib(T.STRING(150)),
  caption: T.TEXT,
  platform: wajib(T.STRING(20)),
  target_audiens: T.STRING(100),
  tanggal_posting: wajib(T.DATEONLY),
  status_konten: { ...wajib(T.STRING(20)), defaultValue: 'draf' }
});

// Relasi antar tabel
function relasi(induk, anak, foreignKey, onDelete) {
  induk.hasMany(anak, { foreignKey, onDelete });
  anak.belongsTo(induk, { foreignKey, onDelete });
}
relasi(Pengguna, RefreshToken, 'id_pengguna', 'CASCADE');
relasi(Pengguna, Pesanan, 'id_pengguna', 'RESTRICT');
relasi(Pengguna, Transaksi, 'id_pengguna', 'RESTRICT');
relasi(Pengguna, KontenPromosi, 'id_pengguna', 'RESTRICT');
relasi(Produk, Bahan, 'id_produk', 'CASCADE');
relasi(Produk, DetailPesanan, 'id_produk', 'RESTRICT');
relasi(Produk, DetailTransaksi, 'id_produk', 'RESTRICT');
relasi(Pesanan, DetailPesanan, 'id_pesanan', 'CASCADE');
relasi(Transaksi, DetailTransaksi, 'id_transaksi', 'CASCADE');
Pesanan.hasOne(Transaksi, { foreignKey: 'id_pesanan', onDelete: 'CASCADE' });
Transaksi.belongsTo(Pesanan, { foreignKey: 'id_pesanan', onDelete: 'CASCADE' });

module.exports = { db, Pengguna, RefreshToken, Produk, Bahan, Pesanan, DetailPesanan, Transaksi, DetailTransaksi, KontenPromosi };
