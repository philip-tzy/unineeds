-- Repair script for the current MVP backend.
-- The backend currently supports only buyer and seller roles.
-- Run this if you previously executed:
-- ALTER TABLE users MODIFY COLUMN role ENUM('buyer', 'seller', 'admin') ...

DELETE FROM users WHERE role = 'admin';

ALTER TABLE users
MODIFY COLUMN role ENUM('buyer', 'seller') NOT NULL DEFAULT 'buyer';
