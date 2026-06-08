import { Link, Outlet } from "react-router-dom";

export default function AppShell() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          UniNeeds
        </Link>
        <nav className="nav-links" aria-label="Navigasi utama">
          <Link to="/">Katalog</Link>
          <Link to="/login">Login</Link>
          <Link to="/seller">Seller</Link>
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}

