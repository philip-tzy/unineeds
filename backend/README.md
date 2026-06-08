# UniNeeds Backend

Backend UniNeeds menggunakan FastAPI, SQLAlchemy, dan MySQL.

## 1. Membuat Virtual Environment

```bash
cd backend
python -m venv .venv
```

Aktifkan virtual environment di Windows:

```bash
.venv\Scripts\activate
```

## 2. Install Dependencies

```bash
pip install -r requirements.txt
```

## 3. Konfigurasi Environment

Salin file contoh environment:

```bash
copy .env.example .env
```

Ubah nilai `DATABASE_URL` sesuai konfigurasi MySQL lokal:

```env
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/unineeds1
```

Pastikan database `unineeds1` sudah dibuat di MySQL sebelum backend dijalankan.

## 4. Menjalankan Script SQL Database

File migration awal tersedia di:

```text
app/migrations/init.sql
```

Jalankan script ini dari folder `backend`:

```bash
mysql -u root -p < app/migrations/init.sql
```

Script tersebut akan membuat database `unineeds1` jika belum ada, lalu membuat tabel utama MVP beserta constraint, foreign key, unique key, enum, index, dan timestamp.

## 5. Menjalankan Seed Data

Ada dua cara seed data.

Cara paling direkomendasikan untuk testing login adalah script Python karena password akan di-hash memakai bcrypt backend:

```bash
python scripts/create_seed_users.py
```

Script ini membuat:

```text
buyer@student.ac.id
seller1@student.ac.id
seller2@student.ac.id
```

Password untuk semua user seed:

```text
Password123
```

Alternatif SQL tersedia di:

```text
app/migrations/seed.sql
```

Jalankan dari folder `backend`:

```bash
mysql -u root -p unineeds1 < app/migrations/seed.sql
```

Catatan: `seed.sql` memakai placeholder password hash. Untuk akun yang bisa login, gunakan script Python atau ganti `@seed_password_hash` di SQL dengan hash bcrypt yang valid.

## 6. Menjalankan FastAPI

```bash
uvicorn app.main:app --reload
```

Backend berjalan di:

```text
http://localhost:8000
```

Health check:

```text
GET http://localhost:8000/health
```

Response:

```json
{
  "success": true,
  "message": "UniNeeds API is running"
}
```

## 7. Authentication Endpoint

Register buyer atau seller:

```text
POST http://localhost:8000/auth/register
```

Login:

```text
POST http://localhost:8000/auth/login
```

Endpoint protected dapat memakai header:

```text
Authorization: Bearer <access_token>
```

## 8. Product Endpoint

Public product catalog:

```text
GET http://localhost:8000/products?search=buku&category=Stationery&page=1&per_page=12
GET http://localhost:8000/products/{product_id}
```

Seller product management memakai token seller:

```text
GET http://localhost:8000/seller/products
POST http://localhost:8000/seller/products
PUT http://localhost:8000/seller/products/{product_id}
PATCH http://localhost:8000/seller/products/{product_id}/status
DELETE http://localhost:8000/seller/products/{product_id}
```

Upload gambar produk memakai form-data dengan field `image`:

```text
POST http://localhost:8000/seller/products/{product_id}/image
```

File produk disimpan di `uploads/products` dan dapat diakses dari frontend melalui path:

```text
/uploads/products/{filename}
```

Seller order management memakai token seller:

```text
GET http://localhost:8000/seller/orders?order_status=waiting_confirmation&payment_status=waiting_verification
GET http://localhost:8000/seller/orders/{order_id}
POST http://localhost:8000/seller/orders/{order_id}/approve-payment
POST http://localhost:8000/seller/orders/{order_id}/reject-payment
POST http://localhost:8000/seller/orders/{order_id}/ship
```

Reject payment membutuhkan body:

```json
{
  "rejection_reason": "Bukti pembayaran tidak jelas"
}
```

## 9. Checkout Endpoint

Checkout memakai token buyer dan cart yang sudah berisi produk dari satu seller:

```text
POST http://localhost:8000/orders/checkout
```

Contoh body:

```json
{
  "shipping_address": "Lobby Gedung A, President University",
  "buyer_note": "Tolong antar setelah jam 12 siang"
}
```

Buyer order tracking:

```text
GET http://localhost:8000/orders/my
GET http://localhost:8000/orders/my/{order_id}
PATCH http://localhost:8000/orders/my/{order_id}/confirm-received
```

Upload bukti pembayaran manual memakai form-data dengan field `proof`:

```text
POST http://localhost:8000/orders/my/{order_id}/payment-proof
```

File bukti pembayaran disimpan di `uploads/payments` dan dapat diakses melalui path:

```text
/uploads/payments/{filename}
```

## 10. Notification Endpoint

Endpoint notifikasi memakai token buyer atau seller:

```text
GET http://localhost:8000/notifications
PATCH http://localhost:8000/notifications/{notification_id}/read
PATCH http://localhost:8000/notifications/read-all
```

## 11. Menjalankan Test Backend

Test backend memakai pytest dan database MySQL khusus testing. Buat database test terlebih dahulu:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS unineeds_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Set environment variable `TEST_DATABASE_URL`.

PowerShell:

```powershell
$env:TEST_DATABASE_URL="mysql+pymysql://root:password@localhost:3306/unineeds_test"
```

Install dependencies test:

```bash
pip install -r requirements.txt
```

Jalankan test dari folder `backend`:

```bash
pytest
```

Test akan membuat dan menghapus tabel di database `unineeds_test`, jadi jangan arahkan `TEST_DATABASE_URL` ke database development utama.
