const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { RefreshToken } = require('../models');

const hashToken = t => crypto.createHash('sha256').update(t).digest('hex');

async function issueTokens(user) {
  const access_token = jwt.sign(
    { id: user.id_pengguna, role: user.role, nama: user.nama },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '1d' }
  );
  const refresh_token = crypto.randomBytes(48).toString('hex');
  await RefreshToken.destroy({ where: { expires_at: { [Op.lt]: new Date() } } });
  await RefreshToken.create({
    id_pengguna: user.id_pengguna,
    token_hash: hashToken(refresh_token),
    expires_at: new Date(Date.now() + Number(process.env.REFRESH_TTL_MIN || 10080) * 60000)
  });
  return { access_token, refresh_token };
}
module.exports = { issueTokens, hashToken };
