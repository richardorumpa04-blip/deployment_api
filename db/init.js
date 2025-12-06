const mysql = require('mysql2/promise');
const config = require('./config');

async function init() {
    const { host, user, password, port, database } = config;
    // Connect without database to ensure we can create it if missing
    const conn = await mysql.createConnection({ host, user, password, port });
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
    await conn.query(`USE \`${database}\`;`);

    // Create table if not exists
    await conn.query(`
            CREATE TABLE IF NOT EXISTS items (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                image VARCHAR(255) DEFAULT NULL,
                quantity INT NOT NULL DEFAULT 0,
                price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);

    // Ensure legacy databases created before `image` column was added get migrated
    try {
        const [cols] = await conn.query("SHOW COLUMNS FROM items LIKE 'image'");
        if (!cols || cols.length === 0) {
            console.log('Migrating items table: adding `image` column');
            await conn.query("ALTER TABLE items ADD COLUMN image VARCHAR(255) DEFAULT NULL");
        }
    } catch (e) {
        // If table doesn't exist yet, ignore — creation above handles it. Otherwise, log.
        console.debug('check/add image column error (ignorable on fresh DB):', e && e.code ? e.code : e);
    }

    // Create users table
    await conn.query(`
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(50) NOT NULL DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Seed sample data only if table empty
    const [rows] = await conn.query('SELECT COUNT(1) as cnt FROM items');
    if (rows && rows[0] && rows[0].cnt === 0) {
        await conn.query(
            'INSERT INTO items (name, description, image, quantity, price) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)',
            ['Sample Item A', 'Contoh item A', null, 10, 9.99, 'Sample Item B', 'Contoh item B', null, 5, 19.5]
        );
    }

    // Seed admin user if no users exist
    const [urows] = await conn.query('SELECT COUNT(1) as cnt FROM users');
    if (urows && urows[0] && urows[0].cnt === 0) {
        // use bcryptjs to hash password
        const bcrypt = require('bcryptjs');
        const adminPass = 'admin123';
        const userPass = 'user123';
        const adminHash = bcrypt.hashSync(adminPass, 10);
        const userHash = bcrypt.hashSync(userPass, 10);
        await conn.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
            ['Admin', 'admin@example.com', adminHash, 'admin', 'User', 'user@example.com', userHash, 'user']);
        console.log('\nSeeded users: admin@example.com / admin123, user@example.com / user123\n');
    }

    await conn.end();
}

module.exports = { init };
