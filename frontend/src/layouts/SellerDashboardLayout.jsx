import { Outlet } from "react-router-dom";
import NotificationMenu from "../components/NotificationMenu.jsx";
import Sidebar from "../components/Sidebar.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";

function SellerDashboardLayout() {
  const { signOut, user } = useAuth();

  return (
    <div className="dashboard-shell">
      <Sidebar />
      <div className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Seller Dashboard</p>
            <h1>{user?.store_name || user?.name || "Seller"}</h1>
          </div>
          <div className="dashboard-header-actions">
            <NotificationMenu />
            <button className="button-secondary" type="button" onClick={signOut}>
              Logout
            </button>
          </div>
        </header>
        <main className="page-main dashboard-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SellerDashboardLayout;
