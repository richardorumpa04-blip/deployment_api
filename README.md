# CRUD App (Express + SQLite)

Project sederhana untuk demo CRUD dengan API yang bisa diuji di Postman dan dashboard frontend.

Lokasi: `e:\laragon\www\Deployment\crud-app`

## Persyaratan
- Node.js (>= 14)
- npm

## Instalasi
Buka terminal (PowerShell) di folder proyek lalu jalankan:

```powershell
cd e:\laragon\www\Deployment\crud-app
npm install
```

## Menjalankan
Jalankan server:

```powershell
npm start
## Persyaratan
- Node.js (>= 14)
- npm
- MySQL / MariaDB (Laragon default)
Server akan berjalan di http://localhost:3000

## Endpoints API
- GET /api/items - ambil semua item
- GET /api/items/:id - ambil item berdasarkan id
- POST /api/items - buat item baru (body JSON: name (string), description (string), quantity (int), price (number))
- PUT /api/items/:id - update item
## Instalasi
Buka terminal (PowerShell) di folder proyek lalu jalankan:

```powershell
cd e:\laragon\www\Deployment\crud-app
npm install
```
- DELETE /api/items/:id - hapus item
Server akan berjalan di http://localhost:3000
Contoh cURL (POST):

## Database (Laragon / phpMyAdmin)

Default koneksi yang digunakan (bisa diubah lewat environment variables):

- DB_HOST (default: 127.0.0.1)
- DB_PORT (default: 3306)
- DB_USER (default: root)
- DB_PASS (default: empty)
- DB_NAME (default: crud_app)

Jika Anda menggunakan Laragon dengan phpMyAdmin, database `crud_app` akan dibuat otomatis saat server dijalankan.

## Endpoints API
curl -X POST http://localhost:3000/api/items -H "Content-Type: application/json" -d '{"name":"Test","description":"abc","quantity":3,"price":12.5}'

Contoh cURL (POST):

Anda juga dapat menggunakan Postman: buat request POST ke `http://localhost:3000/api/items` dengan JSON di body.

```powershell
curl -X POST http://localhost:3000/api/items -H "Content-Type: application/json" -d '{"name":"Test","description":"abc","quantity":3,"price":12.5}'
```
## Catatan teknis
- Database: SQLite di `db/database.sqlite` (dibuat otomatis pada run pertama)
Buka http://localhost:3000 untuk melihat dashboard. Anda bisa menambah, mengedit, dan menghapus item dari UI.

Jika ada error saat menjalankan `npm install` atau `npm start`, salin pesan error dan kirimkan ke saya agar saya bantu perbaiki.
-- Database: MySQL (database `crud_app` dibuat otomatis oleh `db/init.js` saat server start)
-- Schema dan sample data dikelola oleh `db/init.js`

Jika Anda ingin mengganti konfigurasi koneksi, set environment variables sebelum menjalankan server, misal di PowerShell:

```powershell
$env:DB_USER = 'root'; $env:DB_PASS = '' ; npm start
```

## Authentication

Pada run pertama proyek akan menambahkan dua user contoh (seed):

- Admin: email `admin@example.com`, password `admin123` (role: admin)
- User: email `user@example.com`, password `user123` (role: user)

Gunakan halaman login di `/login.html` atau panggil API:

- POST `/api/auth/login` dengan body JSON: { "email": "...", "password": "..." }

Response akan berisi token JWT dan informasi user. Frontend menyimpan token di localStorage.

Perilaku:
- Admin dapat menambah, mengedit, dan menghapus item.
- User biasa hanya dapat melihat item (read-only).

Gambar produk
- Admin dapat mengunggah gambar saat menambah atau mengedit item. Gambar disimpan di `public/uploads`.
- Jika sebuah item memiliki gambar, user (read-only) tetap dapat melihat gambar tersebut di tabel.

Frontend mengirim multipart/form-data ketika ada file, atau JSON jika tidak ada file.

