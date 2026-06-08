import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import { getSellerApprovalStatus } from "../utils/sellerApproval.js";

function SellerApprovalRoute({ children }) {
  const { user, role } = useAuth();

  if (role !== "seller") {
    return children;
  }

  const status = getSellerApprovalStatus(user);

  if (status !== "approved") {
    return <Navigate to="/seller/waiting-approval" replace />;
  }

  return children;
}

export default SellerApprovalRoute;
