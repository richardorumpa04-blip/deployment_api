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

async function getAll() {
    const [rows] = await pool.query('SELECT id, name, description, image, quantity, price, created_at FROM items ORDER BY id DESC');
    try {
        console.debug('[itemModel.getAll] rows=', rows.map(r => ({ id: r.id, image: r.image })));
    } catch (e) { /* ignore logging error */ }
    return rows;
}

async function getById(id) {
    const [rows] = await pool.query('SELECT id, name, description, image, quantity, price, created_at FROM items WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
}

async function create(item) {
    const [result] = await pool.query(
        'INSERT INTO items (name, description, image, quantity, price) VALUES (?, ?, ?, ?, ?)',
        [item.name, item.description || '', item.image || null, item.quantity || 0, item.price || 0.0]
    );
    try { console.debug('[itemModel.create] insertedId=', result.insertId, 'image=', item.image); } catch (e) { }
    return await getById(result.insertId);
}

async function update(id, item) {
    // allow updating image (nullable)
    const [result] = await pool.query(
        'UPDATE items SET name = ?, description = ?, image = ?, quantity = ?, price = ? WHERE id = ?',
        [item.name, item.description || '', item.image || null, item.quantity || 0, item.price || 0.0, id]
    );
    try { console.debug('[itemModel.update] id=', id, 'affected=', result.affectedRows, 'image=', item.image); } catch (e) { }
    const updated = await getById(id);
    return { changes: result.affectedRows, item: updated };
}

async function remove(id) {
    const [result] = await pool.query('DELETE FROM items WHERE id = ?', [id]);
    return result.affectedRows;
}

module.exports = { getAll, getById, create, update, remove };
