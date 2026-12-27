const router = require('express').Router();
const spec = require('../docs/openapi');

router.get('/openapi.json', (req, res) => res.json(spec));
router.get('/', (req, res) => res.send(`<!doctype html>
<html><head><meta charset="utf-8"><title>SiCamil API Docs</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css"></head>
<body><div id="ui"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/api-docs/openapi.json', dom_id: '#ui', persistAuthorization: true });</script>
</body></html>`));
module.exports = router;
