const mysql = require('mysql2/promise');
const dbConfig = require('../db/config');

const pool = mysql.createPool({
    host: dbConfig.host,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    port: dbConfig.port,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
});

async function getByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
}

async function getById(id) {
    const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
}

async function create(user) {
    const [result] = await pool.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [user.name, user.email, user.password, user.role || 'user']);
    return await getById(result.insertId);
}

async function count() {
    const [rows] = await pool.query('SELECT COUNT(1) as cnt FROM users');
    return rows[0].cnt || 0;
}

module.exports = { getByEmail, getById, create, count };
