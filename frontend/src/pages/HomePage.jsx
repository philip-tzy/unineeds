import { Link } from "react-router-dom";

function HomePage() {
  return (
    <section className="hero-section">
      <div className="hero-copy">
        <p className="eyebrow">Student marketplace</p>
        <h1>
          Campus shopping made simple.
        </h1>
        <p>
          Discover campus essentials, check out quickly, and track every order until it is complete.
        </p>
        <div className="hero-actions">
          <Link className="button-primary" to="/register">
            Get Started
          </Link>
          <Link className="button-secondary" to="/login">
            Login
          </Link>
        </div>
      </div>
      <div className="hero-showcase" aria-hidden="true">
        <div className="showcase-card showcase-card-main">
          <span>Back to Campus</span>
          <strong>Diskon perlengkapan kuliah</strong>
          <div className="showcase-bag" />
        </div>
        <div className="showcase-card showcase-card-side">
          <span>20% OFF</span>
          <strong>Produk pilihan minggu ini</strong>
        </div>
      </div>
    </section>
  );
}

export default HomePage;
