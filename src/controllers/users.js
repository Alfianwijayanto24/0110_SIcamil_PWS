const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Pengguna } = require('../models');
const { HttpError, ok, wrap } = require('../utils/http');

const attributes = ['id_pengguna', 'nama', 'email', 'no_hp', 'role', 'status_aktif'];

// REQ-USR-2 + REQ-USR-5: daftar + cari nama/email/peran (iLike = tidak peka huruf besar)
exports.list = wrap(async (req, res) => {
  const { q, role } = req.query;
  const where = {};
  if (q) where[Op.or] = ['nama', 'email', 'role'].map(k => ({ [k]: { [Op.iLike]: `%${q}%` } }));
  if (role) where.role = String(role);
  ok(res, await Pengguna.findAll({ attributes, where, order: [['nama', 'ASC']] }));
});

exports.detail = wrap(async (req, res) => {
  const u = await Pengguna.findByPk(req.params.id, { attributes });
  if (!u) throw new HttpError(404, 'Pengguna tidak ditemukan');
  ok(res, u);
});

// REQ-USR-1
exports.create = wrap(async (req, res) => {
  const { nama, email, password, no_hp, role, status_aktif } = req.body;
  const u = await Pengguna.create({ nama, email, password_hash: await bcrypt.hash(password, 10), no_hp: no_hp || null, role, status_aktif: status_aktif ?? 1 });
  ok(res, { id_pengguna: u.id_pengguna }, 'Pengguna ditambahkan', 201);
});

// REQ-USR-3
exports.update = wrap(async (req, res) => {
  const id = Number(req.params.id);
  const { nama, email, password, no_hp, role, status_aktif } = req.body;
  if (id === req.user.id && (role !== 'admin' || Number(status_aktif ?? 1) === 0)) {
    throw new HttpError(400, 'Anda tidak bisa menurunkan atau menonaktifkan akun sendiri');
  }
  const data = { nama, email, no_hp: no_hp || null, role, status_aktif: status_aktif ?? 1 };
  if (password) data.password_hash = await bcrypt.hash(password, 10);
  const [n] = await Pengguna.update(data, { where: { id_pengguna: id } });
  if (!n) throw new HttpError(404, 'Pengguna tidak ditemukan');
  ok(res, null, 'Pengguna diperbarui');
});

// REQ-USR-4. Bila sudah punya riwayat -> 409 dari error handler
exports.remove = wrap(async (req, res) => {
  if (Number(req.params.id) === req.user.id) throw new HttpError(400, 'Tidak bisa menghapus akun sendiri');
  const n = await Pengguna.destroy({ where: { id_pengguna: req.params.id } });
  if (!n) throw new HttpError(404, 'Pengguna tidak ditemukan');
  ok(res, null, 'Pengguna dihapus');
});
