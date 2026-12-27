// membuat / memperbarui tabel dari model Sequelize
const { db } = require('../src/models');

db.sync({ alter: process.argv.includes('--alter') })
  .then(() => console.log('Tabel siap'))
  .catch(e => { console.error(e.message); process.exitCode = 1; })
  .finally(() => db.close());
