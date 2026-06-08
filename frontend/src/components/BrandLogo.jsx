import { Link } from "react-router-dom";

function BrandLogo({ to = "/", className = "" }) {
  return (
    <Link className={`brand-logo ${className}`.trim()} to={to}>
      <span className="brand-logo-red">Uni</span>
      <span className="brand-logo-blue">Needs.</span>
    </Link>
  );
}

export default BrandLogo;
