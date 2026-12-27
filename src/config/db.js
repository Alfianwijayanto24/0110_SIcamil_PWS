require('dotenv').config();
const pg = require('pg');
const { Sequelize } = require('sequelize');

const { DB_USER, DB_HOST, DB_NAME, DB_PASS, DB_PORT, DB_DIALECT, DB_SSL } = process.env;

module.exports = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
  host: DB_HOST,
  port: Number(DB_PORT || 5432),
  dialect: DB_DIALECT || 'postgres',
  dialectModule: pg, // wajib agar driver pg ikut ter-bundle di Vercel
  logging: false,
  timezone: '+07:00',
  dialectOptions: DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  pool: { max: 5, min: 0, idle: 10000 },
  define: { timestamps: false, freezeTableName: true }
});
