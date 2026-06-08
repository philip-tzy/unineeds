import { NavLink } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";

function Sidebar() {
  return (
    <aside className="sidebar">
      <BrandLogo className="sidebar-brand" to="/seller/dashboard" />
      <nav className="sidebar-nav">
        <NavLink to="/seller/dashboard">Dashboard</NavLink>
        <NavLink to="/seller/products">Products</NavLink>
        <NavLink to="/seller/orders">Orders</NavLink>
        <NavLink to="/seller/profile">Profile</NavLink>
      </nav>
    </aside>
  );
}

export default Sidebar;
