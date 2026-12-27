// spesifikasi OpenAPI 3. Fungsi ep() membuat satu endpoint agar tidak berulang
const paths = {};
const tipe = v => Array.isArray(v) ? { type: 'array', items: tipe(v[0]) }
  : v && typeof v === 'object' ? { type: 'object', properties: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tipe(x)])) }
  : { type: Number.isInteger(v) ? 'integer' : typeof v, example: v };

const json = schema => ({ 'application/json': { schema } });
const respons = { type: 'object', properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: {} } };

function ep(method, url, tag, summary, { body, query = [], publik = false, multipart = false } = {}) {
  const params = [
    ...[...url.matchAll(/{(\w+)}/g)].map(m => ({ name: m[1], in: 'path', required: true, schema: { type: 'integer' } })),
    ...query.map(name => ({ name, in: 'query', schema: { type: 'string' } }))
  ];
  const schema = body && tipe(body);
  if (multipart) schema.properties.foto = { type: 'string', format: 'binary' };
  const sukses = method === 'post' && !/login|refresh|logout/.test(url) ? 201 : 200;
  (paths[url] ||= {})[method] = {
    tags: [tag], summary,
    ...(publik && { security: [] }),
    ...(params.length && { parameters: params }),
    ...(body && { requestBody: { required: true, content: multipart ? { 'multipart/form-data': { schema } } : json(schema) } }),
    responses: {
      [sukses]: { description: 'Berhasil', content: json(respons) },
      ...(!publik && { 401: { description: 'Token tidak ada / kedaluwarsa' }, 403: { description: 'Peran tidak diizinkan' } }),
      ...(body && { 422: { description: 'Input tidak valid' } })
    }
  };
}

const items = [{ id_produk: 1, jumlah: 2 }];
const user = { nama: 'Budi', email: 'budi@mail.com', password: 'rahasia123', no_hp: '081234567890' };
const userAdmin = { ...user, role: 'kasir', status_aktif: 1 };
const produk = { nama_produk: 'Keripik Pisang', deskripsi: '100 gram', harga_jual: 10000, stok: 20, stok_minimum: 5 };
const kalkulasi = { bahan: [{ nama_bahan: 'Singkong', biaya_bahan: 50000 }], biaya_tenaga_kemasan: 20000, biaya_tetap: 300000, jumlah_produksi: 20, target_margin: 40 };
const konten = { judul_konten: 'Produk baru', caption: 'Sudah hadir!', platform: 'Instagram', target_audiens: 'Mahasiswa', tanggal_posting: '2027-01-05', status_konten: 'draf' };

ep('post', '/api/auth/register', 'Auth', 'Daftar pelanggan', { body: user, publik: true });
ep('post', '/api/auth/login', 'Auth', 'Login', { body: { email: 'admin@sicamil.test', password: 'Admin123!' }, publik: true });
ep('post', '/api/auth/refresh', 'Auth', 'Perbarui token', { body: { refresh_token: 'string' }, publik: true });
ep('post', '/api/auth/logout', 'Auth', 'Logout', { body: { refresh_token: 'string' }, publik: true });
ep('get', '/api/auth/me', 'Auth', 'Profil sendiri');

ep('get', '/api/users', 'Users', 'Daftar / cari pengguna', { query: ['q', 'role'] });
ep('post', '/api/users', 'Users', 'Tambah pengguna', { body: userAdmin });
ep('get', '/api/users/{id}', 'Users', 'Detail pengguna');
ep('put', '/api/users/{id}', 'Users', 'Ubah pengguna', { body: userAdmin });
ep('delete', '/api/users/{id}', 'Users', 'Hapus pengguna');

ep('get', '/api/produk', 'Produk', 'Daftar / cari produk', { query: ['q'] });
ep('get', '/api/produk/stok-rendah', 'Produk', 'Stok menipis');
ep('post', '/api/produk', 'Produk', 'Tambah produk', { body: produk, multipart: true });
ep('get', '/api/produk/{id}', 'Produk', 'Detail produk');
ep('put', '/api/produk/{id}', 'Produk', 'Ubah produk', { body: produk, multipart: true });
ep('delete', '/api/produk/{id}', 'Produk', 'Hapus produk');

ep('get', '/api/pesanan', 'Pesanan', 'Daftar / cari pesanan', { query: ['q', 'status'] });
ep('post', '/api/pesanan', 'Pesanan', 'Buat pesanan (pelanggan)', { body: { nama_penerima: 'Budi', no_whatsapp: '081234567890', alamat_pengiriman: 'Jl. Melati 1', metode_pembayaran: 'cod', items } });
ep('get', '/api/pesanan/{id}', 'Pesanan', 'Detail pesanan');
ep('patch', '/api/pesanan/{id}/status', 'Pesanan', 'Ubah status pesanan', { body: { status_pesanan: 'diproses' } });
ep('patch', '/api/pesanan/{id}/pembayaran', 'Pesanan', 'Konfirmasi pembayaran', { body: { status_pembayaran: 'terkonfirmasi' } });
ep('delete', '/api/pesanan/{id}', 'Pesanan', 'Hapus pesanan belum dibayar');

ep('get', '/api/transaksi', 'Transaksi', 'Daftar / cari transaksi', { query: ['tanggal', 'dari', 'sampai', 'produk', 'jenis'] });
ep('post', '/api/transaksi', 'Transaksi', 'Catat penjualan', { body: { items } });
ep('get', '/api/transaksi/{id}', 'Transaksi', 'Detail transaksi');
ep('put', '/api/transaksi/{id}', 'Transaksi', 'Ubah transaksi', { body: { items } });
ep('delete', '/api/transaksi/{id}', 'Transaksi', 'Hapus transaksi');

ep('get', '/api/laporan/ringkasan', 'Laporan', 'Ringkasan harian / bulanan', { query: ['periode', 'tanggal', 'bulan'] });
ep('get', '/api/laporan/tren', 'Laporan', 'Data grafik', { query: ['mode', 'bulan', 'tahun'] });

ep('post', '/api/kalkulator/hitung', 'Kalkulator', 'Pratinjau HPP dan BEP', { body: kalkulasi });
ep('get', '/api/kalkulator', 'Kalkulator', 'Daftar / cari perhitungan', { query: ['q'] });
ep('post', '/api/kalkulator/{id_produk}', 'Kalkulator', 'Simpan / timpa perhitungan', { body: { ...kalkulasi, terapkan_harga: false } });
ep('get', '/api/kalkulator/{id_produk}', 'Kalkulator', 'Detail perhitungan', { query: ['target_penjualan'] });
ep('delete', '/api/kalkulator/{id_produk}', 'Kalkulator', 'Hapus perhitungan');

ep('get', '/api/promosi/template', 'Promosi', 'Template caption');
ep('get', '/api/promosi', 'Promosi', 'Daftar / cari konten', { query: ['q', 'bulan'] });
ep('post', '/api/promosi', 'Promosi', 'Tambah konten', { body: konten });
ep('get', '/api/promosi/{id}', 'Promosi', 'Detail konten');
ep('put', '/api/promosi/{id}', 'Promosi', 'Ubah konten', { body: konten });
ep('patch', '/api/promosi/{id}/status', 'Promosi', 'Ubah status konten', { body: { status_konten: 'terposting' } });
ep('delete', '/api/promosi/{id}', 'Promosi', 'Hapus konten');

module.exports = {
  openapi: '3.0.3',
  info: { title: 'SiCamil API', version: '1.0.0', description: 'Login dulu, salin access_token, lalu klik Authorize.' },
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  security: [{ bearerAuth: [] }],
  paths
};
