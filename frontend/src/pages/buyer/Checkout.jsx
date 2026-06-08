import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import { formatCurrency, getProductImage, getSellerName } from "../../components/ProductCard.jsx";
import { useAuth } from "../../contexts/AuthContext.jsx";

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

function getItemPrice(item) {
  const product = getCartProduct(item);
  return Number(item.price || item.unit_price || product.price || 0);
}

function getItemQuantity(item) {
  return Number(item.quantity || 0);
}

function getCheckoutError(error) {
  const message =
    error.response?.data?.message ||
    error.response?.data?.detail ||
    error.message ||
    "Checkout gagal.";
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("cart") && lowerMessage.includes("empty")) {
    return "Your cart is empty. Add products before checkout.";
  }

  if (lowerMessage.includes("stok") || lowerMessage.includes("stock")) {
      return "Product stock is not enough. Please review your cart items.";
  }

  if (lowerMessage.includes("seller") || lowerMessage.includes("toko")) {
    return "Cart can only contain products from one seller.";
  }

  if (
    lowerMessage.includes("inactive") ||
    lowerMessage.includes("sold_out") ||
    lowerMessage.includes("sold out")
  ) {
    return "Some products are inactive or sold out. Remove them from your cart.";
  }

  return message;
}

function getOrderId(responseData) {
  const payload = responseData?.data || responseData;
  return payload?.order_id || payload?.id || payload?.order?.id || payload?.order?.order_id;
}

function getCheckoutPayload(shippingAddress, buyerNote) {
  const trimmedAddress = shippingAddress.trim();
  const trimmedNote = buyerNote.trim();

  return {
    shipping_address: trimmedAddress,
    buyer_note: trimmedNote || null,
  };
}

function Checkout() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const [cart, setCart] = useState({ items: [] });
  const [shippingAddress, setShippingAddress] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const items = extractItems(cart);
  const total = useMemo(
    () =>
      items.reduce((sum, item) => {
        return sum + getItemPrice(item) * getItemQuantity(item);
      }, 0),
    [items]
  );
  const sellerName = useMemo(() => {
    if (cart?.seller?.store_name || cart?.seller?.name) {
      return cart.seller.store_name || cart.seller.name;
    }

    return items.length > 0 ? getSellerName(getCartProduct(items[0])) : "";
  }, [cart, items]);

  useEffect(() => {
    let isMounted = true;

    async function fetchCart() {
      setIsLoading(true);
      setError("");

      try {
        const response = await axiosClient.get("/cart");
        const nextCart = extractCart(response.data);

        if (isMounted) {
          setCart(nextCart);
        }
      } catch (caughtError) {
        const message = getCheckoutError(caughtError);

        if (isMounted) {
          setError(message);
          window.alert(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchCart();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const key = `unineeds_profile_${role}_${user?.id || user?.email || "current"}`;
    const rawProfile = localStorage.getItem(key);

    if (!rawProfile || shippingAddress) {
      return;
    }

    try {
      const profile = JSON.parse(rawProfile);
      const defaultAddress =
        profile.addresses?.find((address) => address.is_default) || profile.addresses?.[0];

      if (defaultAddress?.address) {
        setShippingAddress(defaultAddress.address);
      }
    } catch {
      localStorage.removeItem(key);
    }
  }, [role, shippingAddress, user]);

  const validateCheckout = () => {
    if (items.length === 0) {
      return "Your cart is empty. Add products before checkout.";
    }

    if (!shippingAddress.trim()) {
      return "Shipping address is required.";
    }

    return "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationMessage = validateCheckout();

    if (validationMessage) {
      setError(validationMessage);
      window.alert(validationMessage);
      return;
    }

    setIsConfirmOpen(true);
  };

  const placeOrder = async () => {
    setIsSubmitting(true);
    setError("");

    try {
      const response = await axiosClient.post(
        "/orders/checkout",
        getCheckoutPayload(shippingAddress, buyerNote)
      );
      const orderId = getOrderId(response.data);

      if (!orderId) {
        throw new Error("Order berhasil dibuat, tetapi order_id tidak ditemukan.");
      }

      window.alert("Order created successfully.");
      navigate(`/buyer/orders/${orderId}/payment`);
    } catch (caughtError) {
      const message = getCheckoutError(caughtError);
      setError(message);
      window.alert(message);
      setIsConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="checkout-page">
      <div className="catalog-header">
        <div>
          <p className="eyebrow">Buyer Checkout</p>
          <h1>Checkout</h1>
          <p className="muted-text">Make sure your address and order summary are correct.</p>
        </div>
      </div>

      {isLoading && <div className="state-box">Loading checkout...</div>}
      {!isLoading && error && items.length === 0 && (
        <div className="state-box error-state">
          <p>{error}</p>
          <Link className="button-secondary" to="/buyer/home">
            Back to catalog
          </Link>
        </div>
      )}
      {!isLoading && !error && items.length === 0 && (
        <div className="state-box">
          <h2>Your cart is empty</h2>
          <p>Add products before checkout.</p>
          <Link className="button-secondary" to="/buyer/home">
            Browse catalog
          </Link>
        </div>
      )}

      {!isLoading && items.length > 0 && (
        <form className="checkout-layout" onSubmit={handleSubmit}>
          <div className="checkout-form">
            <h2>Shipping Information</h2>
            <label>
              Shipping address
              <textarea
                rows="4"
                value={shippingAddress}
                onChange={(event) => setShippingAddress(event.target.value)}
                required
              />
            </label>
            <label>
              Buyer note optional
              <textarea
                rows="3"
                value={buyerNote}
                onChange={(event) => setBuyerNote(event.target.value)}
              />
            </label>
            {error && <p className="form-error">{error}</p>}
          </div>

          <aside className="checkout-summary">
            <p className="eyebrow">Ringkasan Cart</p>
            {sellerName && (
              <div className="summary-row">
                <span>Seller</span>
                <strong>{sellerName}</strong>
              </div>
            )}
            <div className="checkout-items">
              {items.map((item) => {
                const product = getCartProduct(item);
                const imageUrl = getProductImage(product);
                const quantity = getItemQuantity(item);
                const subtotal = getItemPrice(item) * quantity;

                return (
                  <div className="checkout-item" key={item.id || item.cart_item_id}>
                    <div className="checkout-item-image">
                      {imageUrl ? (
                        <img src={imageUrl} alt={product.name} />
                      ) : (
                        <div className="product-image-placeholder">UniNeeds</div>
                      )}
                    </div>
                    <div>
                      <strong>{product.name}</strong>
                      <span>
                        {quantity} x {formatCurrency(getItemPrice(item))}
                      </span>
                    </div>
                    <b>{formatCurrency(subtotal)}</b>
                  </div>
                );
              })}
            </div>
            <div className="summary-row total-row">
              <span>Total pembayaran</span>
              <strong>{formatCurrency(total)}</strong>
            </div>
            <button className="button-danger" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Processing..." : "Place Order"}
            </button>
          </aside>
        </form>
      )}

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Create Order"
        message="Are you sure you want to place this order?"
        confirmLabel="Place Order"
        isLoading={isSubmitting}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={placeOrder}
      />
    </section>
  );
}

export default Checkout;
