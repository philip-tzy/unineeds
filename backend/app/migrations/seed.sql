-- Password hash di bawah adalah placeholder.
-- Untuk testing login yang benar, jalankan backend/scripts/create_seed_users.py
-- agar password di-hash memakai passlib bcrypt dari backend.
SET @seed_password_hash = 'REPLACE_WITH_BCRYPT_HASH_FROM_BACKEND_SCRIPT';

INSERT INTO users (email, password_hash, role, is_active)
SELECT 'buyer@student.ac.id', @seed_password_hash, 'buyer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'buyer@student.ac.id');

INSERT INTO users (email, password_hash, role, is_active)
SELECT 'seller1@student.ac.id', @seed_password_hash, 'seller', TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'seller1@student.ac.id');

INSERT INTO users (email, password_hash, role, is_active)
SELECT 'seller2@student.ac.id', @seed_password_hash, 'seller', TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'seller2@student.ac.id');

INSERT INTO user_profiles (user_id, full_name, phone, address)
SELECT id, 'Buyer Testing', '081200000001', 'President University'
FROM users
WHERE email = 'buyer@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM user_profiles WHERE user_id = users.id
  );

INSERT INTO user_profiles (user_id, full_name, phone, address)
SELECT id, 'Seller One', '081200000002', 'President University'
FROM users
WHERE email = 'seller1@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM user_profiles WHERE user_id = users.id
  );

INSERT INTO user_profiles (user_id, full_name, phone, address)
SELECT id, 'Seller Two', '081200000003', 'President University'
FROM users
WHERE email = 'seller2@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM user_profiles WHERE user_id = users.id
  );

INSERT INTO sellers (user_id, store_name, store_description, store_status, payment_instructions)
SELECT id, 'Campus Bites', 'Menjual makanan dan minuman kampus.', 'active', 'Transfer ke BCA 111111 a.n Campus Bites'
FROM users
WHERE email = 'seller1@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM sellers WHERE user_id = users.id
  );

INSERT INTO sellers (user_id, store_name, store_description, store_status, payment_instructions)
SELECT id, 'UniNeeds Corner', 'Menjual perlengkapan kuliah dan kebutuhan harian.', 'active', 'Transfer ke BCA 222222 a.n UniNeeds Corner'
FROM users
WHERE email = 'seller2@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM sellers WHERE user_id = users.id
  );

INSERT INTO products (seller_id, name, description, price, stock, category, image_url, status)
SELECT s.id, p.name, p.description, p.price, p.stock, p.category, NULL, 'active'
FROM sellers s
JOIN users u ON u.id = s.user_id
JOIN (
  SELECT 'Nasi Ayam Kampus' AS name, 'Nasi ayam praktis untuk makan siang.' AS description, 18000.00 AS price, 20 AS stock, 'Food' AS category
  UNION ALL SELECT 'Es Kopi Susu', 'Kopi susu dingin untuk teman belajar.', 12000.00, 30, 'Food'
  UNION ALL SELECT 'Pulpen Gel Hitam', 'Pulpen gel 0.5mm untuk catatan kuliah.', 5000.00, 50, 'Stationery'
  UNION ALL SELECT 'Buku Catatan A5', 'Buku catatan 80 halaman.', 15000.00, 25, 'Stationery'
  UNION ALL SELECT 'Novel Bekas Pilihan', 'Novel bekas kondisi layak baca.', 35000.00, 8, 'Books'
) p
WHERE u.email = 'seller1@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM products WHERE products.seller_id = s.id AND products.name = p.name
  );

INSERT INTO products (seller_id, name, description, price, stock, category, image_url, status)
SELECT s.id, p.name, p.description, p.price, p.stock, p.category, NULL, 'active'
FROM sellers s
JOIN users u ON u.id = s.user_id
JOIN (
  SELECT 'Kabel Charger Type-C' AS name, 'Kabel charger Type-C 1 meter.' AS description, 25000.00 AS price, 15 AS stock, 'Electronics' AS category
  UNION ALL SELECT 'Mouse Wireless', 'Mouse wireless ringan untuk laptop.', 65000.00, 10, 'Electronics'
  UNION ALL SELECT 'Kaos Kampus', 'Kaos casual bertema kampus.', 75000.00, 12, 'Fashion'
  UNION ALL SELECT 'Totebag Kanvas', 'Totebag kanvas untuk buku dan laptop.', 45000.00, 18, 'Fashion'
  UNION ALL SELECT 'Buku Algoritma Dasar', 'Buku referensi algoritma untuk pemula.', 55000.00, 7, 'Books'
) p
WHERE u.email = 'seller2@student.ac.id'
  AND NOT EXISTS (
    SELECT 1 FROM products WHERE products.seller_id = s.id AND products.name = p.name
  );
