import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";

function PublicLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page-main">
        <Outlet />
      </main>
    </div>
  );
}

export default PublicLayout;
