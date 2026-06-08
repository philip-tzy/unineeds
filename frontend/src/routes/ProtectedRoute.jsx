import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";

function getRoleHome(role) {
  if (role === "seller") {
    return "/seller/dashboard";
  }

  if (role === "buyer") {
    return "/buyer/home";
  }

  return "/";
}

function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();
  const normalizedRole = (role || "").toLowerCase();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(normalizedRole)) {
    return <Navigate to={getRoleHome(normalizedRole)} replace />;
  }

  return children;
}

export default ProtectedRoute;
