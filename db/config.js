// DB config with sensible defaults for Laragon (MySQL)
module.exports = {
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'crud_app',
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
};
