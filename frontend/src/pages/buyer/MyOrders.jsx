import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDateTime } from "../../components/OrderTimeline.jsx";
import { formatCurrency, getSellerName } from "../../components/ProductCard.jsx";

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

function MyOrders() {
  const [orders, setOrders] = useState([]);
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
        const response = await axiosClient.get("/orders/my");

        if (isMounted) {
          setOrders(extractOrders(response.data));
        }
      } catch (caughtError) {
        const message =
          caughtError.response?.data?.message ||
          caughtError.response?.data?.detail ||
          "Order gagal dimuat.";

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

  return (
    <section className="orders-page">
      <div className="catalog-header">
        <div>
          <p className="eyebrow">Buyer Orders</p>
          <h1>Pesanan Saya</h1>
          <p className="muted-text">Pantau status pesanan dan pembayaran Anda.</p>
        </div>
      </div>

      {isLoading && <div className="state-box">Memuat order...</div>}
      {!isLoading && error && <div className="state-box error-state">{error}</div>}
      {!isLoading && !error && orders.length === 0 && (
        <div className="state-box">
          <h2>Belum ada order</h2>
          <p>Checkout produk dari katalog untuk membuat pesanan pertama.</p>
          <Link className="button-secondary" to="/buyer/home">
            Lihat katalog
          </Link>
        </div>
      )}
      {!isLoading && !error && orders.length > 0 && (
        <div className="orders-list">
          {orders.map((order) => (
            <Link className="order-card" key={order.id} to={`/buyer/orders/${order.id}`}>
              <div>
                <p className="product-category">{order.order_code || `Order #${order.id}`}</p>
                <h2>{getSellerName(order)}</h2>
                <span>{formatDateTime(order.created_at)}</span>
              </div>
              <div className="order-card-meta">
                <strong>{formatCurrency(order.total_amount)}</strong>
                <StatusBadge status={order.order_status} />
                <StatusBadge status={order.payment_status || order.payment?.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default MyOrders;
