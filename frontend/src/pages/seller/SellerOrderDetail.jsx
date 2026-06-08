import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import LoadingSpinner from "../../components/LoadingSpinner.jsx";
import OrderTimeline, { formatDateTime } from "../../components/OrderTimeline.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatCurrency, getProductImage } from "../../components/ProductCard.jsx";
import { getPaymentProofUrl } from "../../utils/fileUrl.js";
import { getBuyerName, getPaymentStatus } from "./SellerOrders.jsx";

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

function getBuyerProfile(order) {
  return order.buyer || order.user || order.buyer_profile || {};
}

function SellerOrderDetail() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  const fetchOrder = async ({ silent = false } = {}) => {
    if (!silent) {
      setIsLoading(true);
    }
    setError("");

    try {
      const response = await axiosClient.get(`/seller/orders/${orderId}`);
      setOrder(extractOrder(response.data));
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Detail pesanan seller gagal dimuat.";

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

  const runOrderAction = async (action) => {
    setIsActionLoading(true);

    try {
      if (action === "approve") {
        await axiosClient.post(`/seller/orders/${orderId}/approve-payment`);
        window.alert("Pembayaran berhasil disetujui.");
      }

      if (action === "ship") {
        await axiosClient.post(`/seller/orders/${orderId}/ship`);
        window.alert("Order berhasil ditandai sedang dikirim.");
      }

      setConfirmAction(null);
      await fetchOrder();
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Aksi order gagal diproses.";

      window.alert(message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const rejectPayment = async (event) => {
    event.preventDefault();

    if (!rejectReason.trim()) {
      setRejectError("Alasan penolakan wajib diisi.");
      window.alert("Alasan penolakan wajib diisi.");
      return;
    }

    setIsActionLoading(true);
    setRejectError("");

    try {
      await axiosClient.post(`/seller/orders/${orderId}/reject-payment`, {
        reason: rejectReason.trim(),
        rejection_reason: rejectReason.trim(),
      });
      window.alert("Pembayaran berhasil ditolak.");
      setRejectReason("");
      await fetchOrder();
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Gagal menolak pembayaran.";

      setRejectError(message);
      window.alert(message);
    } finally {
      setIsActionLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Memuat detail pesanan..." />;
  }

  if (error || !order) {
    return (
      <ErrorMessage
        message={error || "Pesanan tidak ditemukan."}
        action={
          <Link className="button-secondary" to="/seller/orders">
            Kembali ke pesanan
          </Link>
        }
      />
    );
  }

  const buyer = getBuyerProfile(order);
  const items = getOrderItems(order);
  const proofUrl = getPaymentProofUrl(order);

  return (
    <section className="seller-order-detail-page">
      <Link className="back-link" to="/seller/orders">
        Kembali ke pesanan
      </Link>

      <div className="order-detail-grid">
        <div className="order-main">
          <div className="order-header-card">
            <p className="eyebrow">Detail Pesanan</p>
            <h1>{order.order_code || `Order #${order.id}`}</h1>
            <p className="muted-text">Dibuat pada {formatDateTime(order.created_at)}</p>
            <div className="status-row">
              <StatusBadge status={order.order_status} />
              <StatusBadge status={getPaymentStatus(order)} />
            </div>
          </div>

          <div className="order-section">
            <h2>Buyer Profile</h2>
            <div className="detail-list">
              <div>
                <span>Nama buyer</span>
                <strong>{getBuyerName(order)}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{buyer.email || order.buyer_email || "-"}</strong>
              </div>
              <div>
                <span>Telepon</span>
                <strong>{buyer.phone || order.buyer_phone || "-"}</strong>
              </div>
            </div>
          </div>

          <div className="order-section">
            <h2>Pengiriman</h2>
            <div className="detail-list">
              <div>
                <span>Shipping address</span>
                <strong>{order.shipping_address || "-"}</strong>
              </div>
              <div>
                <span>Buyer note</span>
                <strong>{order.buyer_note || "-"}</strong>
              </div>
            </div>
          </div>

          <div className="order-section">
            <h2>Order Items</h2>
            {items.length ? (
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
            ) : (
              <EmptyState message="Item order tidak tersedia." />
            )}
          </div>

          <div className="order-section">
            <h2>Payment Proof</h2>
            {proofUrl ? (
              <div className="payment-proof">
                <img src={proofUrl} alt="Bukti pembayaran buyer" />
              </div>
            ) : (
              <p className="muted-text">Buyer belum mengupload bukti pembayaran.</p>
            )}
          </div>
        </div>

        <aside className="order-side">
          <div className="order-section">
            <h2>Total Amount</h2>
            <strong className="detail-price">{formatCurrency(order.total_amount)}</strong>
          </div>

          <div className="order-section">
            <h2>Timeline</h2>
            <OrderTimeline histories={order.order_status_history || order.status_history || []} />
          </div>

          {order.order_status === "waiting_confirmation" && (
            <div className="seller-action-panel">
              <button className="button-danger" type="button" onClick={() => setConfirmAction("approve")}>
                Approve Payment
              </button>
              <form className="reject-form" onSubmit={rejectPayment}>
                <label>
                  Alasan penolakan
                  <textarea
                    rows="3"
                    value={rejectReason}
                    onChange={(event) => setRejectReason(event.target.value)}
                    required
                  />
                </label>
                {rejectError && <p className="form-error">{rejectError}</p>}
                <button className="button-secondary" type="submit" disabled={isActionLoading}>
                  {isActionLoading ? "Memproses..." : "Reject Payment"}
                </button>
              </form>
            </div>
          )}

          {order.order_status === "processing" && (
            <button className="button-danger" type="button" onClick={() => setConfirmAction("ship")}>
              Ship Order
            </button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        isOpen={confirmAction === "approve"}
        title="Approve Payment"
        message="Apakah Anda yakin ingin menyetujui pembayaran ini?"
        confirmLabel="Approve Payment"
        isLoading={isActionLoading}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => runOrderAction("approve")}
      />
      <ConfirmDialog
        isOpen={confirmAction === "ship"}
        title="Ship Order"
        message="Apakah Anda yakin ingin menandai order ini sedang dikirim?"
        confirmLabel="Ship Order"
        isLoading={isActionLoading}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => runOrderAction("ship")}
      />
    </section>
  );
}

export default SellerOrderDetail;
