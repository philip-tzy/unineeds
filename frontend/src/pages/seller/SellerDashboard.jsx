import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDateTime } from "../../components/OrderTimeline.jsx";
import { formatCurrency, getSellerName } from "../../components/ProductCard.jsx";

const emptySummary = {
  active_products: 0,
  total_orders: 0,
  waiting_confirmation: 0,
  processing: 0,
  shipped: 0,
  completed_revenue: 0,
  recent_orders: [],
};

function extractSummary(responseData) {
  return responseData?.data || responseData || emptySummary;
}

function extractList(responseData, key) {
  const payload = responseData?.data || responseData;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.items)) {
    return payload.items;
  }

  if (Array.isArray(payload?.[key])) {
    return payload[key];
  }

  return [];
}

function buildSummaryFromLists(products, orders) {
  const completedOrders = orders.filter((order) => order.order_status === "completed");

  return {
    active_products: products.filter((product) => !product.status || product.status === "active").length,
    total_orders: orders.length,
    waiting_confirmation: orders.filter(
      (order) =>
        order.order_status === "waiting_verification" ||
        order.order_status === "waiting_confirmation" ||
        order.payment_status === "waiting_verification" ||
        order.payment?.status === "waiting_verification"
    ).length,
    processing: orders.filter((order) => order.order_status === "processing").length,
    shipped: orders.filter((order) => order.order_status === "shipped").length,
    completed_revenue: completedOrders.reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    ),
    recent_orders: [...orders]
      .sort((first, second) => new Date(second.created_at || 0) - new Date(first.created_at || 0))
      .slice(0, 5),
  };
}

function MetricCard({ label, value }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function SellerDashboard() {
  const [summary, setSummary] = useState(emptySummary);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchSummary({ silent = false } = {}) {
      if (!silent) {
        setIsLoading(true);
      }
      setError("");

      try {
        const [productsResponse, ordersResponse] = await Promise.all([
          axiosClient.get("/seller/products"),
          axiosClient.get("/seller/orders"),
        ]);

        if (isMounted) {
          setSummary(
            buildSummaryFromLists(
              extractList(productsResponse.data, "products"),
              extractList(ordersResponse.data, "orders")
            )
          );
        }
      } catch (caughtError) {
        const message =
          caughtError.response?.status === 401
            ? "Your session has expired. Please log in again."
            : caughtError.response?.data?.message ||
              caughtError.response?.data?.detail ||
              "Dashboard summary failed to load.";

        if (isMounted) {
          setError(message);
          if (caughtError.response?.status !== 401) {
            window.alert(message);
          }
        }
      } finally {
        if (isMounted) {
          if (!silent) {
            setIsLoading(false);
          }
        }
      }
    }

    fetchSummary();
    const intervalId = window.setInterval(() => {
      fetchSummary({ silent: true });
    }, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <section className="seller-dashboard-page">
      {isLoading && <div className="state-box">Memuat dashboard seller...</div>}
      {!isLoading && error && <div className="state-box error-state">{error}</div>}
      {!isLoading && !error && (
        <>
          <div className="metric-grid">
            <MetricCard label="Active products" value={summary.active_products} />
            <MetricCard label="Incoming orders" value={summary.total_orders} />
            <MetricCard label="Waiting confirmation" value={summary.waiting_confirmation} />
            <MetricCard label="Processing" value={summary.processing} />
            <MetricCard label="Shipped" value={summary.shipped} />
            <MetricCard
              label="Completed revenue"
              value={formatCurrency(summary.completed_revenue)}
            />
          </div>

          <div className="seller-shortcuts">
            <Link className="shortcut-card" to="/seller/products">
              <span>Manage Products</span>
              <strong>Add, edit, and upload images</strong>
            </Link>
            <Link className="shortcut-card" to="/seller/orders">
              <span>Incoming Orders</span>
              <strong>View and process orders</strong>
            </Link>
            <Link className="shortcut-card" to="/seller/orders?status=waiting_confirmation">
              <span>Payment Verification</span>
              <strong>Review buyer payment proofs</strong>
            </Link>
          </div>

          <div className="order-section">
            <h2>Recent Orders</h2>
            {summary.recent_orders?.length ? (
              <div className="seller-recent-orders">
                {summary.recent_orders.map((order) => (
                  <Link className="seller-order-row" key={order.id} to={`/seller/orders/${order.id}`}>
                    <div>
                      <strong>{order.order_code || `Order #${order.id}`}</strong>
                      <span>{getSellerName(order)}</span>
                    </div>
                    <span>{formatDateTime(order.created_at)}</span>
                    <strong>{formatCurrency(order.total_amount)}</strong>
                    <StatusBadge status={order.order_status} />
                    <StatusBadge status={order.payment_status || order.payment?.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="state-box compact-state">
                <p>No recent orders yet.</p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default SellerDashboard;
