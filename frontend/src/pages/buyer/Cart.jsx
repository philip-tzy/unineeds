import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import { formatCurrency, getProductImage, getSellerName } from "../../components/ProductCard.jsx";

function extractCart(responseData) {
  const payload = responseData?.data || responseData;

  if (Array.isArray(payload)) {
    return { items: payload };
  }

  if (payload?.cart) {
    return payload.cart;
  }

  return payload || { items: [] };
}

function extractItems(cart) {
  if (Array.isArray(cart?.items)) {
    return cart.items;
  }

  if (Array.isArray(cart?.cart_items)) {
    return cart.cart_items;
  }

  return [];
}

function getCartProduct(item) {
  return item.product || item;
}

function getItemQuantity(item) {
  return Number(item.quantity || 0);
}

function getItemPrice(item) {
  const product = getCartProduct(item);
  return Number(item.price || item.unit_price || product.price || 0);
}

function getItemStock(item) {
  const product = getCartProduct(item);
  return Number(product.stock ?? item.stock ?? 0);
}

function getItemId(item) {
  return item.id || item.cart_item_id;
}

function getFriendlyError(error) {
  const message =
    error.response?.data?.message ||
    error.response?.data?.detail ||
    error.message ||
    "Terjadi kesalahan pada cart.";

  if (
    message.toLowerCase().includes("seller") ||
    message.toLowerCase().includes("toko")
  ) {
      return "Cart can only contain products from one seller. Complete or clear your cart before choosing products from another seller.";
  }

  return message;
}

function Cart() {
  const [cart, setCart] = useState({ items: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const items = extractItems(cart);

  const fetchCart = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await axiosClient.get("/cart");
      setCart(extractCart(response.data));
    } catch (caughtError) {
      const message = getFriendlyError(caughtError);
      setError(message);
      window.alert(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const sellerName = useMemo(() => {
    if (cart?.seller?.store_name || cart?.seller?.name) {
      return cart.seller.store_name || cart.seller.name;
    }

    const firstProduct = getCartProduct(items[0] || {});
    return items.length > 0 ? getSellerName(firstProduct) : "";
  }, [cart, items]);

  const total = useMemo(
    () =>
      items.reduce((sum, item) => {
        return sum + getItemPrice(item) * getItemQuantity(item);
      }, 0),
    [items]
  );

  const handleUpdateQuantity = async (item, nextQuantity) => {
    const itemId = getItemId(item);
    const quantity = Number(nextQuantity);
    const stock = getItemStock(item);

    if (!quantity || quantity < 1) {
      window.alert("Quantity tidak boleh kurang dari 1.");
      return;
    }

    if (quantity > stock) {
      window.alert(`Quantity tidak boleh melebihi stok (${stock}).`);
      return;
    }

    setUpdatingItemId(itemId);

    try {
      await axiosClient.patch(`/cart/items/${itemId}`, { quantity });
      await fetchCart();
    } catch (caughtError) {
      const message = getFriendlyError(caughtError);
      window.alert(message);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const deleteItem = async (item) => {
    const itemId = getItemId(item);

    setUpdatingItemId(itemId);

    try {
      await axiosClient.delete(`/cart/items/${itemId}`);
      await fetchCart();
      window.alert("Item berhasil dihapus dari cart.");
    } catch (caughtError) {
      const message = getFriendlyError(caughtError);
      window.alert(message);
    } finally {
      setUpdatingItemId(null);
      setConfirmAction(null);
    }
  };

  const clearCart = async () => {
    if (items.length === 0) {
      return;
    }

    setIsClearing(true);

    try {
      await axiosClient.delete("/cart/clear");
      await fetchCart();
      window.alert("Cart berhasil dikosongkan.");
    } catch (caughtError) {
      const message = getFriendlyError(caughtError);
      window.alert(message);
    } finally {
      setIsClearing(false);
      setConfirmAction(null);
    }
  };

  return (
    <section className="cart-page">
      <div className="catalog-header">
        <div>
          <p className="eyebrow">Buyer Cart</p>
          <h1>Cart</h1>
          <p className="muted-text">Review your products before checkout.</p>
        </div>
      </div>

      {isLoading && <div className="state-box">Loading cart...</div>}
      {!isLoading && error && <div className="state-box error-state">{error}</div>}
      {!isLoading && !error && items.length === 0 && (
        <div className="state-box">
          <h2>Your cart is empty</h2>
          <p>Add products from the catalog first.</p>
          <Link className="button-secondary" to="/buyer/home">
            Browse catalog
          </Link>
        </div>
      )}

      {!isLoading && !error && items.length > 0 && (
        <div className="cart-layout">
          <div className="cart-list">
            {sellerName && (
              <div className="seller-summary">
                <span>Seller</span>
                <strong>{sellerName}</strong>
              </div>
            )}

            {items.map((item) => {
              const product = getCartProduct(item);
              const imageUrl = getProductImage(product);
              const itemId = getItemId(item);
              const quantity = getItemQuantity(item);
              const price = getItemPrice(item);
              const stock = getItemStock(item);
              const subtotal = price * quantity;
              const isUpdating = updatingItemId === itemId;

              return (
                <article className="cart-item" key={itemId}>
                  <div className="cart-item-image">
                    {imageUrl ? (
                      <img src={imageUrl} alt={product.name} />
                    ) : (
                      <div className="product-image-placeholder">UniNeeds</div>
                    )}
                  </div>
                  <div className="cart-item-info">
                    <p className="product-category">{product.category || "Lainnya"}</p>
                    <h2>{product.name}</h2>
                    <p className="product-seller">{getSellerName(product)}</p>
                    <p className="stock-line">Stock {stock}</p>
                  </div>
                  <div className="cart-item-actions">
                    <strong>{formatCurrency(price)}</strong>
                    <label>
                      Quantity
                      <input
                        min="1"
                        max={stock}
                        type="number"
                        value={quantity}
                        disabled={isUpdating}
                        onChange={(event) => handleUpdateQuantity(item, event.target.value)}
                      />
                    </label>
                    <p className="cart-subtotal">Subtotal {formatCurrency(subtotal)}</p>
                    <button
                      className="text-button"
                      type="button"
                      disabled={isUpdating}
                      onClick={() => setConfirmAction({ type: "delete", item })}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="cart-summary">
            <p className="eyebrow">Ringkasan</p>
            <div className="summary-row">
              <span>Total items</span>
              <strong>{items.length}</strong>
            </div>
            <div className="summary-row total-row">
              <span>Total</span>
              <strong>{formatCurrency(total)}</strong>
            </div>
            <Link className="button-primary" to="/buyer/checkout">
              Checkout
            </Link>
            <button
              className="button-secondary"
              type="button"
              disabled={isClearing}
              onClick={() => setConfirmAction({ type: "clear" })}
            >
              {isClearing ? "Clearing..." : "Clear Cart"}
            </button>
          </aside>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmAction?.type === "delete"}
        title="Remove Item"
        message="Are you sure you want to remove this item from your cart?"
        confirmLabel="Remove"
        isLoading={Boolean(updatingItemId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => deleteItem(confirmAction.item)}
      />
      <ConfirmDialog
        isOpen={confirmAction?.type === "clear"}
        title="Clear Cart"
        message="Are you sure you want to clear all items from your cart?"
        confirmLabel="Clear Cart"
        isLoading={isClearing}
        onCancel={() => setConfirmAction(null)}
        onConfirm={clearCart}
      />
    </section>
  );
}

export default Cart;
