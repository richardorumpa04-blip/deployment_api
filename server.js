require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const bodyParser = require('express').json;
const dbInit = require('./db/init');

// JWT secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret_in_prod';

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize DB (creates database and tables if needed) and start server
app.use(cors());
app.use(bodyParser());

// API routes
const authRouter = require('./routes/auth');
const itemsRouter = require('./routes/items');
app.use('/api/auth', authRouter);
app.use('/api/items', itemsRouter);

// Serve static frontend
app.use(express.static(path.join(__dirname, 'public')));

// Fallback to index.html for SPA
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

(async () => {
    try {
        await dbInit.init();
        app.listen(PORT, () => {
            console.log(`Server listening on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Failed to initialize database:', err);
        process.exit(1);
    }
})();
