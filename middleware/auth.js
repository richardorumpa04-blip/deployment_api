const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret_in_prod';

async function authenticate(req, res, next) {
    // try multiple places for the token: Authorization header, x-access-token header, or query param `token`
    let token = null;
    const header = req.headers['authorization'] || req.headers['Authorization'];
    if (header) {
        const parts = String(header).split(' ');
        if (parts.length === 2 && parts[0] === 'Bearer') token = parts[1];
    }
    if (!token && req.headers['x-access-token']) token = req.headers['x-access-token'];
    if (!token && req.query && req.query.token) token = req.query.token;

    if (!token) {
        req.user = null;
        return next();
    }
    try {
        const payload = jwt.verify(token, JWT_SECRET);
        // attach user payload (id, email, role)
        req.user = payload;
    } catch (err) {
        req.user = null;
    }
    return next();
}

function requireAuth(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    next();
}

function requireAdmin(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden - admin only' });
    next();
}

module.exports = { authenticate, requireAuth, requireAdmin };
