// PostgreSQL menolak id bukan angka, jadi dicegat di sini (404, bukan 500)
module.exports = (req, res, next, value) =>
  /^[1-9]\d{0,8}$/.test(value) ? next() : res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
