const xss = require('xss');
const clean = v =>
  typeof v === 'string' ? xss(v.trim())
  : Array.isArray(v) ? v.map(clean)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k.includes('password') ? x : clean(x)]))
  : v;
module.exports = (req, res, next) => { if (req.body) req.body = clean(req.body); next(); };