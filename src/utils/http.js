class HttpError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors; }
}
const ok = (res, data, message = 'Berhasil', status = 200) => res.status(status).json({ success: true, message, data });
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
module.exports = { HttpError, ok, wrap };