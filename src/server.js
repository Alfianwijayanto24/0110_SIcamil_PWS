const app = require('./app');
const { db } = require('./models');
const port = process.env.PORT || 3000;

db.authenticate()
  .then(() => app.listen(port, '0.0.0.0', () => console.log('SiCamil API jalan di port ' + port)))
  .catch(e => { console.error('Gagal terhubung ke PostgreSQL:', e.message); process.exit(1); });
