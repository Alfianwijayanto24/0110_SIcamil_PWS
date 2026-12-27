const bcrypt = require('bcryptjs');
const { db, Pengguna, Produk } = require('../src/models');

(async () => {
  const users = [
    ['Admin SiCamil', 'admin@sicamil.test', 'Admin123!', 'admin'],
    ['Kasir Satu', 'kasir@sicamil.test', 'Kasir123!', 'kasir'],
    ['Pelanggan Uji', 'pelanggan@sicamil.test', 'Pelanggan123!', 'pelanggan']
  ];
  for (const [nama, email, pw, role] of users) {
    await Pengguna.findOrCreate({ where: { email }, defaults: { nama, role, password_hash: await bcrypt.hash(pw, 10) } });
  }
  if ((await Produk.count()) === 0) {
    await Produk.bulkCreate([
      { nama_produk: 'Keripik Singkong Balado', deskripsi: 'Pedas manis, 150 gram', harga_jual: 12000, hpp_unit: 7000, stok: 50, stok_minimum: 10 },
      { nama_produk: 'Makaroni Bantet', deskripsi: 'Gurih renyah, 200 gram', harga_jual: 10000, hpp_unit: 6000, stok: 40, stok_minimum: 10 },
      { nama_produk: 'Basreng Pedas', deskripsi: 'Daun jeruk, 100 gram', harga_jual: 15000, hpp_unit: 9000, stok: 30, stok_minimum: 8 }
    ]);
  }
  console.log('Seed selesai');
  await db.close();
})().catch(async e => { console.error(e.message); process.exitCode = 1; await db.close(); });
