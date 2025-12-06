-- Schema for items table
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0.0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Sample data
INSERT INTO items (name, description, quantity, price) VALUES
('Sample Item A', 'Contoh item A', 10, 9.99),
('Sample Item B', 'Contoh item B', 5, 19.5);
