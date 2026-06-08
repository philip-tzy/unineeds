import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";

function BuyerLayout() {
  return (
    <div className="app-shell">
      <Navbar variant="buyer" />
      <main className="page-main">
        <Outlet />
      </main>
    </div>
  );
}

export default BuyerLayout;
