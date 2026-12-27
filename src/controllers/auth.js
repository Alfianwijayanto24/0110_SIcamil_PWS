const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Pengguna, RefreshToken } = require('../models');
const { issueTokens, hashToken } = require('../utils/tokens');
const { HttpError, ok, wrap } = require('../utils/http');

const publicUser = u => ({ id_pengguna: u.id_pengguna, nama: u.nama, email: u.email, no_hp: u.no_hp, role: u.role });

// REQ-AUT-1: registrasi hanya untuk pelanggan (role dipaksa di server)
exports.register = wrap(async (req, res) => {
  const { nama, email, password, no_hp } = req.body;
  const u = await Pengguna.create({ nama, email, password_hash: await bcrypt.hash(password, 10), no_hp: no_hp || null, role: 'pelanggan' });
  ok(res, { id_pengguna: u.id_pengguna }, 'Registrasi berhasil, silakan login', 201);
});

// REQ-AUT-1 + REQ-AUT-4: login semua peran, keluarkan access + refresh token
exports.login = wrap(async (req, res) => {
  const u = await Pengguna.findOne({ where: { email: req.body.email } });
  if (!u || !(await bcrypt.compare(req.body.password, u.password_hash))) throw new HttpError(401, 'Email atau password salah');
  if (!u.status_aktif) throw new HttpError(403, 'Akun dinonaktifkan, hubungi admin');
  ok(res, { ...(await issueTokens(u)), user: publicUser(u) }, 'Login berhasil');
});

// REQ-AUT-5/6: tukar refresh token (dirotasi). Gagal = 401, klien harus login ulang
exports.refresh = wrap(async (req, res) => {
  const token_hash = hashToken(req.body.refresh_token);
  const sesi = await RefreshToken.findOne({ where: { token_hash, expires_at: { [Op.gt]: new Date() } }, include: Pengguna });
  await RefreshToken.destroy({ where: { token_hash } });
  const u = sesi?.pengguna;
  if (!u || !u.status_aktif) throw new HttpError(401, 'Sesi berakhir, silakan login ulang');
  ok(res, { ...(await issueTokens(u)), user: publicUser(u) });
});

// REQ-AUT-3: logout mencabut refresh token
exports.logout = wrap(async (req, res) => {
  const token = req.body?.refresh_token;
  if (token) await RefreshToken.destroy({ where: { token_hash: hashToken(String(token)) } });
  ok(res, null, 'Logout berhasil');
});

exports.me = wrap(async (req, res) => {
  const u = await Pengguna.findByPk(req.user.id);
  if (!u) throw new HttpError(404, 'Pengguna tidak ditemukan');
  ok(res, publicUser(u));
});
