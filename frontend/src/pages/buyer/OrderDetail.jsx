import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import OrderTimeline, { formatDateTime } from "../../components/OrderTimeline.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatCurrency, getProductImage, getSellerName } from "../../components/ProductCard.jsx";
import { getPaymentProofUrl } from "../../utils/fileUrl.js";

function extractOrder(responseData) {
  const payload = responseData?.data || responseData;
  return payload?.order || payload;
}

function getOrderItems(order) {
  if (Array.isArray(order?.order_items)) {
    return order.order_items;
  }

  if (Array.isArray(order?.items)) {
    return order.items;
  }

  return [];
}

function getItemProduct(item) {
  return item.product || item;
}

function OrderDetail() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const fetchOrder = async ({ silent = false } = {}) => {
    if (!silent) {
      setIsLoading(true);
    }
    setError("");

    try {
      const response = await axiosClient.get(`/orders/my/${orderId}`);
      setOrder(extractOrder(response.data));
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Detail order gagal dimuat.";

      setError(message);
      window.alert(message);
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchOrder();
    const intervalId = window.setInterval(() => {
      fetchOrder({ silent: true });
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [orderId]);

  const confirmReceived = async () => {
    setIsConfirming(true);

    try {
      await axiosClient.patch(`/orders/my/${orderId}/confirm-received`);
      window.alert("Pesanan berhasil dikonfirmasi selesai.");
      setIsConfirmOpen(false);
      await fetchOrder();
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Gagal mengonfirmasi pesanan.";

      window.alert(message);
    } finally {
      setIsConfirming(false);
    }
  };

  if (isLoading) {
    return <div className="state-box">Memuat detail order...</div>;
  }

  if (error || !order) {
    return (
      <div className="state-box error-state">
        <p>{error || "Order tidak ditemukan."}</p>
        <Link className="button-secondary" to="/buyer/orders">
          Kembali ke order
        </Link>
      </div>
    );
  }

  const items = getOrderItems(order);
  const proofUrl = getPaymentProofUrl(order);

  return (
    <section className="order-detail-page">
      <Link className="back-link" to="/buyer/orders">
        Kembali ke pesanan
      </Link>

      <div className="order-detail-grid">
        <div className="order-main">
          <div className="order-header-card">
            <p className="eyebrow">Detail Order</p>
            <h1>{order.order_code || `Order #${order.id}`}</h1>
            <p className="muted-text">Dibuat pada {formatDateTime(order.created_at)}</p>
            <div className="status-row">
              <StatusBadge status={order.order_status} />
              <StatusBadge status={order.payment_status || order.payment?.status || order.payment?.payment_status} />
            </div>
          </div>

          <div className="order-section">
            <h2>Informasi Order</h2>
            <div className="detail-list">
              <div>
                <span>Seller</span>
                <strong>{getSellerName(order)}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{formatCurrency(order.total_amount)}</strong>
              </div>
              <div>
                <span>Alamat pengiriman</span>
                <strong>{order.shipping_address || "-"}</strong>
              </div>
              <div>
                <span>Catatan buyer</span>
                <strong>{order.buyer_note || "-"}</strong>
              </div>
            </div>
          </div>

          <div className="order-section">
            <h2>Item Order</h2>
            <div className="order-items">
              {items.map((item) => {
                const product = getItemProduct(item);
                const imageUrl = getProductImage(product);
                const quantity = Number(item.quantity || 0);
                const price = Number(item.price || item.unit_price || product.price || 0);

                return (
                  <div className="order-item" key={item.id || product.id}>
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
                        {quantity} x {formatCurrency(price)}
                      </span>
                    </div>
                    <b>{formatCurrency(quantity * price)}</b>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="order-section">
            <h2>Payment Proof</h2>
            {proofUrl ? (
              <div className="payment-proof">
                <img src={proofUrl} alt="Bukti pembayaran" />
              </div>
            ) : (
              <p className="muted-text">Bukti pembayaran belum diupload.</p>
            )}
          </div>
        </div>

        <aside className="order-side">
          <div className="order-section">
            <h2>Timeline</h2>
            <OrderTimeline histories={order.order_status_history || order.status_history || []} />
          </div>

          {order.order_status === "pending_payment" && (
            <Link className="button-danger" to={`/buyer/orders/${order.id || orderId}/payment`}>
              Upload bukti pembayaran
            </Link>
          )}

          {order.order_status === "shipped" && (
            <button className="button-danger" type="button" onClick={() => setIsConfirmOpen(true)}>
              Barang Sudah Diterima
            </button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Konfirmasi Penerimaan"
        message="Apakah Anda yakin barang sudah diterima?"
        confirmLabel="Ya, sudah diterima"
        isLoading={isConfirming}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={confirmReceived}
      />
    </section>
  );
}

export default OrderDetail;
