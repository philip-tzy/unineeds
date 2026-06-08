from sqlalchemy import select

from app.models import CartItem, Order, Product, Seller, User


BUYER_EMAIL = "buyer-test@student.ac.id"
SELLER_EMAIL = "seller-test@student.ac.id"
SELLER_TWO_EMAIL = "seller-two-test@student.ac.id"
PASSWORD = "Password123"


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register_buyer(client, email: str = BUYER_EMAIL) -> dict:
    response = client.post(
        "/auth/register",
        json={
            "email": email,
            "password": PASSWORD,
            "role": "buyer",
            "full_name": "Buyer Test",
            "phone": "08123456789",
            "address": "President University",
        },
    )
    assert response.status_code == 201
    return response.json()["data"]["user"]


def register_seller(client, email: str = SELLER_EMAIL, store_name: str = "Campus Store") -> dict:
    response = client.post(
        "/auth/register",
        json={
            "email": email,
            "password": PASSWORD,
            "role": "seller",
            "full_name": "Seller Test",
            "phone": "08123456789",
            "address": "President University",
            "store_name": store_name,
            "store_description": "Menjual kebutuhan kampus",
            "payment_instructions": f"Transfer ke BCA 123456 a.n {store_name}",
        },
    )
    assert response.status_code == 201
    return response.json()["data"]["user"]


def login(client, email: str) -> str:
    response = client.post(
        "/auth/login",
        json={"email": email, "password": PASSWORD},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["token_type"] == "bearer"
    assert data["access_token"]
    return data["access_token"]


def create_product(client, seller_token: str, name: str = "Buku Test", stock: int = 10) -> dict:
    response = client.post(
        "/seller/products",
        headers=auth_headers(seller_token),
        json={
            "name": name,
            "description": "Produk untuk testing",
            "price": 15000,
            "stock": stock,
            "category": "Books",
            "status": "active",
        },
    )
    assert response.status_code == 201
    return response.json()["data"]["product"]


def setup_buyer_seller_product(client):
    register_buyer(client)
    register_seller(client)
    buyer_token = login(client, BUYER_EMAIL)
    seller_token = login(client, SELLER_EMAIL)
    product = create_product(client, seller_token)
    return buyer_token, seller_token, product


def checkout_order(client, buyer_token: str) -> dict:
    response = client.post(
        "/orders/checkout",
        headers=auth_headers(buyer_token),
        json={
            "shipping_address": "Lobby Gedung A, President University",
            "buyer_note": "Tolong antar setelah jam 12 siang",
        },
    )
    assert response.status_code == 201
    return response.json()["data"]["order"]


def test_register_buyer_success(client):
    user = register_buyer(client)
    assert user["email"] == BUYER_EMAIL
    assert user["role"] == "buyer"


def test_register_seller_success_creates_seller_profile(client, db_session):
    user = register_seller(client)
    seller_user = db_session.scalar(select(User).where(User.email == SELLER_EMAIL))
    seller = db_session.scalar(select(Seller).where(Seller.user_id == seller_user.id))
    assert user["role"] == "seller"
    assert seller is not None
    assert seller.store_name == "Campus Store"


def test_login_success_returns_jwt(client):
    register_buyer(client)
    token = login(client, BUYER_EMAIL)
    assert isinstance(token, str)
    assert len(token) > 20


def test_buyer_cannot_access_seller_endpoint(client):
    register_buyer(client)
    buyer_token = login(client, BUYER_EMAIL)
    response = client.get("/seller/products", headers=auth_headers(buyer_token))
    assert response.status_code == 403


def test_seller_cannot_access_buyer_cart(client):
    register_seller(client)
    seller_token = login(client, SELLER_EMAIL)
    response = client.get("/cart", headers=auth_headers(seller_token))
    assert response.status_code == 403


def test_seller_can_create_product(client):
    register_seller(client)
    seller_token = login(client, SELLER_EMAIL)
    product = create_product(client, seller_token)
    assert product["name"] == "Buku Test"
    assert product["status"] == "active"


def test_buyer_can_view_active_products(client):
    setup_buyer_seller_product(client)
    response = client.get("/products")
    assert response.status_code == 200
    items = response.json()["data"]["items"]
    assert len(items) == 1
    assert items[0]["name"] == "Buku Test"


def test_buyer_can_add_product_to_cart(client):
    buyer_token, _, product = setup_buyer_seller_product(client)
    response = client.post(
        "/cart/items",
        headers=auth_headers(buyer_token),
        json={"product_id": product["id"], "quantity": 2},
    )
    assert response.status_code == 201
    cart = response.json()["data"]["cart"]
    assert cart["total_items"] == 2


def test_buyer_cannot_checkout_empty_cart(client):
    register_buyer(client)
    buyer_token = login(client, BUYER_EMAIL)
    response = client.post(
        "/orders/checkout",
        headers=auth_headers(buyer_token),
        json={"shipping_address": "Lobby Gedung A"},
    )
    assert response.status_code == 400
    assert response.json()["error_code"] == "CART_EMPTY"


def test_buyer_cannot_checkout_mixed_seller_cart(client, db_session):
    register_buyer(client)
    register_seller(client, SELLER_EMAIL, "Seller One")
    register_seller(client, SELLER_TWO_EMAIL, "Seller Two")
    buyer_token = login(client, BUYER_EMAIL)
    seller_one_token = login(client, SELLER_EMAIL)
    seller_two_token = login(client, SELLER_TWO_EMAIL)
    product_one = create_product(client, seller_one_token, "Produk Seller One")
    product_two = create_product(client, seller_two_token, "Produk Seller Two")
    buyer = db_session.scalar(select(User).where(User.email == BUYER_EMAIL))
    db_session.add_all(
        [
            CartItem(buyer_id=buyer.id, product_id=product_one["id"], quantity=1),
            CartItem(buyer_id=buyer.id, product_id=product_two["id"], quantity=1),
        ]
    )
    db_session.commit()

    response = client.post(
        "/orders/checkout",
        headers=auth_headers(buyer_token),
        json={"shipping_address": "Lobby Gedung A"},
    )
    assert response.status_code == 400
    assert response.json()["message"] == "Cart only supports one seller for MVP"


def test_checkout_success_reduces_stock(client, db_session):
    buyer_token, _, product = setup_buyer_seller_product(client)
    client.post(
        "/cart/items",
        headers=auth_headers(buyer_token),
        json={"product_id": product["id"], "quantity": 3},
    )
    order = checkout_order(client, buyer_token)
    db_session.expire_all()
    updated_product = db_session.get(Product, product["id"])
    assert order["order_status"] == "pending_payment"
    assert updated_product.stock == 7


def test_payment_to_completed_order_flow(client, db_session):
    buyer_token, seller_token, product = setup_buyer_seller_product(client)
    client.post(
        "/cart/items",
        headers=auth_headers(buyer_token),
        json={"product_id": product["id"], "quantity": 1},
    )
    order = checkout_order(client, buyer_token)
    order_id = order["id"]

    upload_response = client.post(
        f"/orders/my/{order_id}/payment-proof",
        headers=auth_headers(buyer_token),
        files={"proof": ("payment.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert upload_response.status_code == 200
    assert upload_response.json()["data"]["payment_status"] == "waiting_verification"

    approve_response = client.post(
        f"/seller/orders/{order_id}/approve-payment",
        headers=auth_headers(seller_token),
    )
    assert approve_response.status_code == 200
    assert approve_response.json()["data"]["order"]["order_status"] == "processing"

    ship_response = client.post(
        f"/seller/orders/{order_id}/ship",
        headers=auth_headers(seller_token),
    )
    assert ship_response.status_code == 200
    assert ship_response.json()["data"]["order"]["order_status"] == "shipped"

    confirm_response = client.patch(
        f"/orders/my/{order_id}/confirm-received",
        headers=auth_headers(buyer_token),
    )
    assert confirm_response.status_code == 200
    assert confirm_response.json()["data"]["order"]["order_status"] == "completed"
    db_session.expire_all()
    persisted_order = db_session.get(Order, order_id)
    assert persisted_order.completed_at is not None


def test_seller_cannot_view_other_seller_order(client, db_session):
    buyer_token, seller_one_token, product = setup_buyer_seller_product(client)
    register_seller(client, SELLER_TWO_EMAIL, "Other Seller")
    seller_two_token = login(client, SELLER_TWO_EMAIL)
    client.post(
        "/cart/items",
        headers=auth_headers(buyer_token),
        json={"product_id": product["id"], "quantity": 1},
    )
    order = checkout_order(client, buyer_token)

    response = client.get(
        f"/seller/orders/{order['id']}",
        headers=auth_headers(seller_two_token),
    )
    assert response.status_code == 403
