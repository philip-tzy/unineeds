import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { formatDateTime } from "./OrderTimeline.jsx";

function extractNotifications(responseData) {
  const payload = responseData?.data || responseData;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.items)) {
    return payload.items;
  }

  if (Array.isArray(payload?.notifications)) {
    return payload.notifications;
  }

  return [];
}

function isUnread(notification) {
  if (typeof notification.is_read === "boolean") {
    return !notification.is_read;
  }

  if (typeof notification.read === "boolean") {
    return !notification.read;
  }

  return !notification.read_at;
}

function getNotificationTarget(notification, role) {
  if (notification.url || notification.link || notification.target_url) {
    return notification.url || notification.link || notification.target_url;
  }

  const orderId = notification.order_id || notification.order?.id || notification.metadata?.order_id;
  const productId =
    notification.product_id || notification.product?.id || notification.metadata?.product_id;

  if (orderId) {
    return role === "seller" ? `/seller/orders/${orderId}` : `/buyer/orders/${orderId}`;
  }

  if (productId) {
    return role === "seller" ? `/seller/products` : `/buyer/products/${productId}`;
  }

  return role === "seller" ? "/seller/dashboard" : "/buyer/home";
}

function NotificationMenu() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();
  const menuRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = useMemo(
    () => notifications.filter((notification) => isUnread(notification)).length,
    [notifications]
  );

  const fetchNotifications = async ({ silent = false } = {}) => {
    if (!isAuthenticated) {
      return;
    }

    if (!silent) {
      setIsLoading(true);
    }
    setError("");

    try {
      const response = await axiosClient.get("/notifications");
      setNotifications(extractNotifications(response.data));
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Notifikasi gagal dimuat.";

      setError(message);
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchNotifications();

    if (!isAuthenticated) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      fetchNotifications({ silent: true });
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [isAuthenticated]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  if (!isAuthenticated) {
    return null;
  }

  const markAsRead = async (notificationId) => {
    try {
      await axiosClient.patch(`/notifications/${notificationId}/read`);
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true, read: true, read_at: notification.read_at || new Date().toISOString() }
            : notification
        )
      );
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Notifikasi gagal ditandai dibaca.";

      setError(message);
      window.alert(message);
    }
  };

  const openNotification = async (notification) => {
    if (isUnread(notification)) {
      await markAsRead(notification.id);
    }

    setIsOpen(false);
    navigate(getNotificationTarget(notification, role));
  };

  const markAllAsRead = async () => {
    try {
      await axiosClient.patch("/notifications/read-all");
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
          read: true,
          read_at: notification.read_at || new Date().toISOString(),
        }))
      );
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Semua notifikasi gagal ditandai dibaca.";

      setError(message);
      window.alert(message);
    }
  };

  return (
    <div className="notification-menu" ref={menuRef}>
      <button
        className="notification-trigger"
        type="button"
        aria-label="Buka notifikasi"
        onClick={() => {
          setIsOpen((current) => !current);
          if (!isOpen) {
            fetchNotifications();
          }
        }}
      >
        <span aria-hidden="true">!</span>
        {unreadCount > 0 && <b>{unreadCount}</b>}
      </button>

      {isOpen && (
        <div className="notification-panel">
          <div className="notification-header">
            <strong>Notifikasi</strong>
            <button className="text-button" type="button" disabled={unreadCount === 0} onClick={markAllAsRead}>
              Tandai semua dibaca
            </button>
          </div>

          {isLoading && <p className="notification-state">Memuat notifikasi...</p>}
          {!isLoading && error && <p className="notification-state error-text">{error}</p>}
          {!isLoading && !error && notifications.length === 0 && (
            <p className="notification-state">Belum ada notifikasi.</p>
          )}
          {!isLoading && !error && notifications.length > 0 && (
            <div className="notification-list">
              {notifications.map((notification) => (
                <article
                  className={`notification-item ${isUnread(notification) ? "is-unread" : ""}`}
                  key={notification.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openNotification(notification)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      openNotification(notification);
                    }
                  }}
                >
                  <div>
                    <strong>{notification.title || notification.type || "Notifikasi"}</strong>
                    <p>{notification.message || notification.body || "-"}</p>
                    <time>{formatDateTime(notification.created_at)}</time>
                  </div>
                  {isUnread(notification) && (
                    <button
                      className="text-button"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        markAsRead(notification.id);
                      }}
                    >
                      Dibaca
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationMenu;
