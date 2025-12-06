const express = require('express');
const router = express.Router();
const Item = require('../models/itemModel');
const { authenticate, requireAdmin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ensure uploads dir exists
const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// multer setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
        cb(null, name);
    }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// attach auth info (if any) to req.user for all item routes
router.use(authenticate);

// GET /api/items
router.get('/', async (req, res) => {
    try {
        const items = await Item.getAll();
        res.json(items);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/items/:id
router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const item = await Item.getById(id);
        if (!item) return res.status(404).json({ error: 'Item not found' });
        res.json(item);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/items
// POST with optional image upload
router.post('/', requireAdmin, upload.single('image'), async (req, res) => {
    try {
        const body = req.body || {};
        console.debug('[items POST /] user=', req.user);
        console.debug('[items POST /] body keys=', Object.keys(body));
        console.debug('[items POST /] file=', req.file ? { originalname: req.file.originalname, filename: req.file.filename, size: req.file.size } : null);
        const name = body.name;
        if (!name || typeof name !== 'string') return res.status(400).json({ error: 'Invalid or missing `name`' });
        const q = Number.isInteger(Number(body.quantity)) ? Number(body.quantity) : parseInt(body.quantity || 0, 10);
        const p = Number(parseFloat(body.price || 0)) || 0;
        // support both multipart upload (req.file) and upload-first flow where client sends body.image
        const image = req.file ? req.file.filename : (body.image ? String(body.image) : null);
        const created = await Item.create({ name, description: body.description, quantity: q, price: p, image });
        res.status(201).json(created);
    } catch (err) {
        console.error('[items POST /] error:', err && err.stack ? err.stack : err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DEBUG route: list uploaded files and DB image references (admin only)
router.get('/__debug/files', requireAdmin, async (req, res) => {
    try {
        const files = fs.readdirSync(UPLOAD_DIR).filter(f => !f.startsWith('.'));
        const items = await Item.getAll();
        res.json({ files, items: items.map(i => ({ id: i.id, image: i.image })) });
    } catch (err) {
        console.error('[items DEBUG files] error:', err && err.stack ? err.stack : err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Upload-only endpoint. Use this to upload an image first, then send a JSON update/create referencing the returned filename.
// This helps avoid issues with PUT + multipart where some clients/proxies strip headers or body fields.
router.post('/upload', requireAdmin, upload.single('image'), async (req, res) => {
    try {
        console.debug('[items POST /upload] user=', req.user);
        console.debug('[items POST /upload] headers=', { 'content-type': req.headers['content-type'] });
        if (!req.file) {
            console.debug('[items POST /upload] no file present, req.body keys=', Object.keys(req.body || {}));
            return res.status(400).json({ error: 'No file uploaded' });
        }
        console.debug('[items POST /upload] uploaded file=', { originalname: req.file.originalname, filename: req.file.filename, size: req.file.size });
        // return filename so client can reference it in a subsequent JSON request
        res.json({ filename: req.file.filename, originalname: req.file.originalname });
    } catch (err) {
        console.error('[items POST /upload] error:', err && err.stack ? err.stack : err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/items/:id
// PUT with optional image (multipart/form-data). Use field name 'image'.
router.put('/:id', requireAdmin, upload.single('image'), async (req, res) => {
    try {
        // DEBUG: log incoming multipart request info to help diagnose missing fields
        try {
            console.debug('[items PUT/:id] content-type =', req.headers['content-type'] || req.headers['Content-Type']);
            console.debug('[items PUT/:id] authorization header present =', !!(req.headers && (req.headers.authorization || req.headers.Authorization)));
            console.debug('[items PUT/:id] req.body keys =', req.body && Object.keys(req.body));
            console.debug('[items PUT/:id] req.file =', req.file ? { originalname: req.file.originalname, filename: req.file.filename, size: req.file.size } : null);
        } catch (e) { console.error('debug log failed', e); }
        const id = Number(req.params.id);
        const existing = await Item.getById(id);
        if (!existing) return res.status(404).json({ error: 'Item not found' });

        const body = req.body || {};
        console.debug('[items PUT/:id] user=', req.user);
        console.debug('[items PUT/:id] body=', body);
        const name = body.name;
        if (!name || typeof name !== 'string') return res.status(400).json({ error: 'Invalid or missing `name`' });
        const q = Number.isInteger(Number(body.quantity)) ? Number(body.quantity) : parseInt(body.quantity || 0, 10);
        const p = Number(parseFloat(body.price || 0)) || 0;
        // determine image: priority - new multipart upload (req.file) -> body.image (upload-first) -> keep existing
        let image = existing.image || null;
        if (req.file) {
            // remove old file if exists
            if (existing.image) {
                const oldPath = path.join(UPLOAD_DIR, existing.image);
                try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (e) { console.error('failed to remove old image', e); }
            }
            image = req.file.filename;
        } else if (body.image) {
            // client provided filename (upload-first flow)
            image = String(body.image);
        }
        const result = await Item.update(id, { name, description: body.description, quantity: q, price: p, image });
        if (result.changes === 0) return res.status(400).json({ error: 'No changes made' });
        res.json(result.item);
    } catch (err) {
        console.error('[items PUT/:id] error:', err && err.stack ? err.stack : err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Some clients or proxies may not forward multipart PUT bodies correctly.
// Provide a POST-based update route that accepts multipart/form-data as an alternative
// (client will call POST /api/items/:id when uploading files).
router.post('/:id', requireAdmin, upload.single('image'), async (req, res) => {
    try {
        // DEBUG: log incoming multipart request info to help diagnose missing fields
        try {
            console.debug('[items POST/:id] content-type =', req.headers['content-type'] || req.headers['Content-Type']);
            console.debug('[items POST/:id] authorization header present =', !!(req.headers && (req.headers.authorization || req.headers.Authorization)));
            console.debug('[items POST/:id] req.body keys =', req.body && Object.keys(req.body));
            console.debug('[items POST/:id] req.file =', req.file ? { originalname: req.file.originalname, filename: req.file.filename, size: req.file.size } : null);
        } catch (e) { console.error('debug log failed', e); }
        const id = Number(req.params.id);
        const existing = await Item.getById(id);
        if (!existing) return res.status(404).json({ error: 'Item not found' });

        const body = req.body || {};
        console.debug('[items POST/:id] user=', req.user);
        console.debug('[items POST/:id] body=', body);
        const name = body.name;
        if (!name || typeof name !== 'string') return res.status(400).json({ error: 'Invalid or missing `name`' });
        const q = Number.isInteger(Number(body.quantity)) ? Number(body.quantity) : parseInt(body.quantity || 0, 10);
        const p = Number(parseFloat(body.price || 0)) || 0;
        // determine image for POST/:id similar to PUT
        let image = existing.image || null;
        if (req.file) {
            if (existing.image) {
                const oldPath = path.join(UPLOAD_DIR, existing.image);
                try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (e) { console.error('failed to remove old image', e); }
            }
            image = req.file.filename;
        } else if (body.image) {
            image = String(body.image);
        }
        const result = await Item.update(id, { name, description: body.description, quantity: q, price: p, image });
        if (result.changes === 0) return res.status(400).json({ error: 'No changes made' });
        res.json(result.item);
    } catch (err) {
        console.error('[items POST/:id] error:', err && err.stack ? err.stack : err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/items/:id
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await Item.getById(id);
        if (!existing) return res.status(404).json({ error: 'Item not found' });
        // remove image file if exists
        if (existing.image) {
            const p = path.join(UPLOAD_DIR, existing.image);
            try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (e) { console.error('failed to remove image', e); }
        }
        const changes = await Item.remove(id);
        res.json({ deleted: changes === 1 });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
