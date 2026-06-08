import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import LoadingSpinner from "../../components/LoadingSpinner.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDateTime } from "../../components/OrderTimeline.jsx";
import { formatCurrency } from "../../components/ProductCard.jsx";

const orderStatusOptions = [
  ["all", "All order statuses"],
  ["pending_payment", "Pending Payment"],
  ["waiting_confirmation", "Waiting Seller Confirmation"],
  ["processing", "Processing"],
  ["shipped", "Shipped"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
];

const paymentStatusOptions = [
  ["all", "All payment statuses"],
  ["unpaid", "Unpaid"],
  ["waiting_verification", "Waiting Verification"],
  ["paid", "Paid"],
  ["rejected", "Rejected"],
  ["refunded", "Refunded"],
];

function extractOrders(responseData) {
  const payload = responseData?.data || responseData;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.items)) {
    return payload.items;
  }

  if (Array.isArray(payload?.orders)) {
    return payload.orders;
  }

  return [];
}

function getBuyerName(order) {
  return (
    order.buyer?.full_name ||
    order.buyer?.name ||
    order.user?.full_name ||
    order.user?.name ||
    order.buyer_name ||
    "Buyer"
  );
}

function getPaymentStatus(order) {
  return order.payment_status || order.payment?.status || order.payment?.payment_status || "unpaid";
}

function SellerOrders() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [orderStatus, setOrderStatus] = useState(searchParams.get("status") || "all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchOrders({ silent = false } = {}) {
      if (!silent) {
        setIsLoading(true);
      }
      setError("");

      try {
        const response = await axiosClient.get("/seller/orders");

        if (isMounted) {
          setOrders(extractOrders(response.data));
        }
      } catch (caughtError) {
        const message =
          caughtError.response?.data?.message ||
          caughtError.response?.data?.detail ||
          "Pesanan seller gagal dimuat.";

        if (isMounted) {
          setError(message);
          window.alert(message);
        }
      } finally {
        if (isMounted) {
          if (!silent) {
            setIsLoading(false);
          }
        }
      }
    }

    fetchOrders();
    const intervalId = window.setInterval(() => {
      fetchOrders({ silent: true });
    }, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        const matchesOrderStatus = orderStatus === "all" || order.order_status === orderStatus;
        const matchesPaymentStatus = paymentStatus === "all" || getPaymentStatus(order) === paymentStatus;

        return matchesOrderStatus && matchesPaymentStatus;
      }),
    [orders, orderStatus, paymentStatus]
  );

  return (
    <section className="seller-orders-page">
      <div className="seller-page-header">
        <div>
          <p className="eyebrow">Seller Orders</p>
          <h1>Incoming Orders</h1>
          <p className="muted-text">Manage buyer orders, payments, and shipping.</p>
        </div>
      </div>

      <div className="seller-filter-bar">
        <label>
          Order status
          <select value={orderStatus} onChange={(event) => setOrderStatus(event.target.value)}>
            {orderStatusOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Payment status
          <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
            {paymentStatusOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading && <LoadingSpinner message="Loading seller orders..." />}
      {!isLoading && error && <ErrorMessage message={error} />}
      {!isLoading && !error && filteredOrders.length === 0 && (
        <EmptyState
          title="No orders found"
          message="No orders match the current filters."
        />
      )}
      {!isLoading && !error && filteredOrders.length > 0 && (
        <div className="seller-orders-table">
          <div className="seller-orders-head">
            <span>Order</span>
            <span>Buyer</span>
            <span>Total</span>
            <span>Status Order</span>
            <span>Status Payment</span>
            <span>Tanggal</span>
          </div>
          {filteredOrders.map((order) => (
            <Link className="seller-orders-row" key={order.id} to={`/seller/orders/${order.id}`}>
              <strong>{order.order_code || `Order #${order.id}`}</strong>
              <span>{getBuyerName(order)}</span>
              <strong>{formatCurrency(order.total_amount)}</strong>
              <StatusBadge status={order.order_status} />
              <StatusBadge status={getPaymentStatus(order)} />
              <span>{formatDateTime(order.created_at)}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default SellerOrders;
export { getBuyerName, getPaymentStatus };
