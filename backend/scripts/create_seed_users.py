from __future__ import annotations

import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models import Product, Seller, User, UserProfile


SEED_PASSWORD = "Password123"

USERS = [
    {
        "email": "buyer@student.ac.id",
        "role": "buyer",
        "full_name": "Buyer Testing",
        "phone": "081200000001",
        "address": "President University",
    },
    {
        "email": "seller1@student.ac.id",
        "role": "seller",
        "full_name": "Seller One",
        "phone": "081200000002",
        "address": "President University",
        "store_name": "Campus Bites",
        "store_description": "Menjual makanan dan minuman kampus.",
        "payment_instructions": "Transfer ke BCA 111111 a.n Campus Bites",
    },
    {
        "email": "seller2@student.ac.id",
        "role": "seller",
        "full_name": "Seller Two",
        "phone": "081200000003",
        "address": "President University",
        "store_name": "UniNeeds Corner",
        "store_description": "Menjual perlengkapan kuliah dan kebutuhan harian.",
        "payment_instructions": "Transfer ke BCA 222222 a.n UniNeeds Corner",
    },
]

PRODUCTS = {
    "seller1@student.ac.id": [
        ("Nasi Ayam Kampus", "Nasi ayam praktis untuk makan siang.", 18000, 20, "Food"),
        ("Es Kopi Susu", "Kopi susu dingin untuk teman belajar.", 12000, 30, "Food"),
        ("Pulpen Gel Hitam", "Pulpen gel 0.5mm untuk catatan kuliah.", 5000, 50, "Stationery"),
        ("Buku Catatan A5", "Buku catatan 80 halaman.", 15000, 25, "Stationery"),
        ("Novel Bekas Pilihan", "Novel bekas kondisi layak baca.", 35000, 8, "Books"),
    ],
    "seller2@student.ac.id": [
        ("Kabel Charger Type-C", "Kabel charger Type-C 1 meter.", 25000, 15, "Electronics"),
        ("Mouse Wireless", "Mouse wireless ringan untuk laptop.", 65000, 10, "Electronics"),
        ("Kaos Kampus", "Kaos casual bertema kampus.", 75000, 12, "Fashion"),
        ("Totebag Kanvas", "Totebag kanvas untuk buku dan laptop.", 45000, 18, "Fashion"),
        ("Buku Algoritma Dasar", "Buku referensi algoritma untuk pemula.", 55000, 7, "Books"),
    ],
}


def upsert_user(db, seed_user: dict) -> User:
    user = db.scalar(select(User).where(User.email == seed_user["email"]))
    password_hash = get_password_hash(SEED_PASSWORD)

    if user:
        user.password_hash = password_hash
        user.role = seed_user["role"]
        user.is_active = True
    else:
        user = User(
            email=seed_user["email"],
            password_hash=password_hash,
            role=seed_user["role"],
            is_active=True,
        )
        db.add(user)
        db.flush()

    if user.profile:
        user.profile.full_name = seed_user["full_name"]
        user.profile.phone = seed_user["phone"]
        user.profile.address = seed_user["address"]
    else:
        user.profile = UserProfile(
            full_name=seed_user["full_name"],
            phone=seed_user["phone"],
            address=seed_user["address"],
        )

    if seed_user["role"] == "seller":
        if user.seller:
            user.seller.store_name = seed_user["store_name"]
            user.seller.store_description = seed_user["store_description"]
            user.seller.payment_instructions = seed_user["payment_instructions"]
            user.seller.store_status = "active"
        else:
            user.seller = Seller(
                store_name=seed_user["store_name"],
                store_description=seed_user["store_description"],
                payment_instructions=seed_user["payment_instructions"],
                store_status="active",
            )

    db.flush()
    return user


def seed_products(db, seller_user: User) -> None:
    seller = seller_user.seller
    for name, description, price, stock, category in PRODUCTS[seller_user.email]:
        product = db.scalar(
            select(Product).where(Product.seller_id == seller.id, Product.name == name)
        )
        if product:
            product.description = description
            product.price = price
            product.stock = stock
            product.category = category
            product.status = "active"
        else:
            db.add(
                Product(
                    seller_id=seller.id,
                    name=name,
                    description=description,
                    price=price,
                    stock=stock,
                    category=category,
                    status="active",
                )
            )


def main() -> None:
    db = SessionLocal()
    try:
        users_by_email = {}
        for seed_user in USERS:
            user = upsert_user(db, seed_user)
            users_by_email[user.email] = user

        for seller_email in PRODUCTS:
            seed_products(db, users_by_email[seller_email])

        db.commit()
        print("Seed data created successfully.")
        print(f"Password for all seed users: {SEED_PASSWORD}")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()

