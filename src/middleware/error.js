module.exports = (err, req, res, next) => {
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ success: false, message: 'Data sudah dipakai di riwayat transaksi/pesanan. Nonaktifkan atau nolkan stoknya saja.' });
  }
  if (err.name === 'MulterError' || err.message === 'FORMAT_FOTO') {
    return res.status(400).json({ success: false, message: 'Foto harus JPG/PNG/WEBP maksimal 2 MB' });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ success: false, message: status === 500 ? 'Terjadi kesalahan pada server' : err.message, errors: err.errors });
};
