const multer = require('multer');

// file disimpan di memori dulu, lalu diteruskan ke services/storage.js
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? cb(null, true) : cb(new Error('FORMAT_FOTO'))
});
