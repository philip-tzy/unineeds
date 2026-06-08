import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import BrandLogo from "./BrandLogo.jsx";
import NotificationMenu from "./NotificationMenu.jsx";

function Navbar({ variant = "public" }) {
  const { isAuthenticated, role, signOut, user } = useAuth();
  const buyerHome = "/buyer/home";
  const sellerHome = "/seller/dashboard";
  const dashboardPath = role === "seller" ? sellerHome : buyerHome;

  return (
    <header className="topbar">
      <BrandLogo to={isAuthenticated ? dashboardPath : "/"} />
      <nav className="nav-links">
        {variant === "buyer" ? (
          <>
            <NavLink to="/buyer/home">Home</NavLink>
            <NavLink to="/buyer/cart">Cart</NavLink>
            <NavLink to="/buyer/orders">Orders</NavLink>
            <NavLink to="/buyer/profile">Profile</NavLink>
          </>
        ) : (
          <>
            <NavLink to="/">Home</NavLink>
            {isAuthenticated && <NavLink to={dashboardPath}>Dashboard</NavLink>}
          </>
        )}

        {isAuthenticated ? (
          <>
            <NotificationMenu />
            <span className="user-chip">{user?.full_name || user?.name || user?.email || role}</span>
            <button className="text-button" type="button" onClick={signOut}>
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink className="button-link" to="/register">
              Register
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
