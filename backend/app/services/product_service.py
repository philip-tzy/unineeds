from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models import Product, Seller, User
from app.schemas.product import ProductCreate, ProductStatusUpdate, ProductUpdate
from app.utils.exceptions import forbidden, not_found


def get_seller_for_user(db: Session, user: User) -> Seller:
    seller = db.scalar(select(Seller).where(Seller.user_id == user.id))
    if not seller:
        raise not_found("Seller profile not found", "SELLER_PROFILE_NOT_FOUND")
    return seller


def list_public_products(
    db: Session,
    search: str | None,
    category: str | None,
    page: int,
    per_page: int,
) -> tuple[list[Product], int]:
    filters = [Product.status == "active", Product.stock > 0]

    if search:
        filters.append(Product.name.ilike(f"%{search.strip()}%"))

    if category:
        filters.append(Product.category == category.strip())

    total = db.scalar(select(func.count()).select_from(Product).where(*filters)) or 0
    products = db.scalars(
        select(Product)
        .options(joinedload(Product.seller))
        .where(*filters)
        .order_by(Product.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    ).all()

    return list(products), total


def get_public_product_detail(db: Session, product_id: int) -> Product:
    product = db.scalar(
        select(Product)
        .options(joinedload(Product.seller))
        .where(
            Product.id == product_id,
            Product.status == "active",
            Product.stock > 0,
        )
    )

    if not product:
        raise not_found("Product not found", "PRODUCT_NOT_FOUND")

    return product


def list_seller_products(db: Session, seller: Seller) -> list[Product]:
    return list(
        db.scalars(
            select(Product)
            .where(Product.seller_id == seller.id)
            .order_by(Product.created_at.desc())
        ).all()
    )


def create_seller_product(
    db: Session,
    seller: Seller,
    payload: ProductCreate,
) -> Product:
    product = Product(
        seller_id=seller.id,
        name=payload.name,
        description=payload.description,
        price=payload.price,
        stock=payload.stock,
        category=payload.category,
        image_url=payload.image_url,
        status=payload.status,
    )

    db.add(product)
    db.commit()
    db.refresh(product)
    return product


def get_owned_product(db: Session, seller: Seller, product_id: int) -> Product:
    product = db.scalar(select(Product).where(Product.id == product_id))

    if not product:
        raise not_found("Product not found", "PRODUCT_NOT_FOUND")

    if product.seller_id != seller.id:
        raise forbidden(
            "Seller cannot access product owned by another seller",
            "PRODUCT_OWNERSHIP_FORBIDDEN",
        )

    return product


def update_seller_product(
    db: Session,
    seller: Seller,
    product_id: int,
    payload: ProductUpdate,
) -> Product:
    product = get_owned_product(db, seller, product_id)
    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product


def update_seller_product_status(
    db: Session,
    seller: Seller,
    product_id: int,
    payload: ProductStatusUpdate,
) -> Product:
    product = get_owned_product(db, seller, product_id)
    product.status = payload.status

    db.commit()
    db.refresh(product)
    return product


def soft_delete_seller_product(db: Session, seller: Seller, product_id: int) -> Product:
    product = get_owned_product(db, seller, product_id)
    product.status = "deleted"
    db.commit()
    db.refresh(product)

    return product


def update_product_image_url(
    db: Session,
    seller: Seller,
    product_id: int,
    image_url: str,
) -> Product:
    product = get_owned_product(db, seller, product_id)
    product.image_url = image_url

    db.commit()
    db.refresh(product)
    return product
