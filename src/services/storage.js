// Supabase Storage bila SUPABASE_URL diisi, folder uploads/ bila kosong (lokal)
const fs = require('fs/promises');
const path = require('path');

const dir = path.join(__dirname, '..', '..', 'uploads');
const cloud = () => process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY;
const bucket = () => process.env.SUPABASE_BUCKET || 'produk';
// kunci baru (sb_secret_...) cukup di header apikey, kunci lama (JWT) di dua header
const auth = () => {
  const key = process.env.SUPABASE_SECRET_KEY;
  return key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: 'Bearer ' + key };
};
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

async function simpanFoto(file) {
  const nama = Date.now() + '-' + Math.round(Math.random() * 1e6) + EXT[file.mimetype];
  if (!cloud()) {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, nama), file.buffer);
    return '/uploads/' + nama;
  }
  const r = await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${bucket()}/${nama}`, {
    method: 'POST', headers: { ...auth(), 'Content-Type': file.mimetype }, body: file.buffer
  });
  if (!r.ok) throw new Error('Upload foto gagal: ' + await r.text());
  return `${process.env.SUPABASE_URL}/storage/v1/object/public/${bucket()}/${nama}`;
}

async function hapusFoto(url) {
  if (!url) return;
  const nama = url.split('/').pop();
  try {
    if (url.startsWith('/uploads/')) await fs.unlink(path.join(dir, nama));
    else if (cloud()) await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${bucket()}/${nama}`, { method: 'DELETE', headers: auth() });
  } catch { /* foto lama sudah tidak ada */ }
}
module.exports = { simpanFoto, hapusFoto };
