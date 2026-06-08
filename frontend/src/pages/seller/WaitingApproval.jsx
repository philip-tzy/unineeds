import { Link } from "react-router-dom";
import StatusBadge from "../../components/StatusBadge.jsx";
import { useAuth } from "../../contexts/AuthContext.jsx";
import {
  getSellerApprovalStatus,
  getSellerRejectionReason,
} from "../../utils/sellerApproval.js";

function WaitingApproval() {
  const { user, signOut } = useAuth();
  const status = getSellerApprovalStatus(user);
  const rejectionReason = getSellerRejectionReason(user);

  return (
    <section className="approval-page">
      <div className="approval-card">
        <p className="eyebrow">Seller Approval</p>
        <h1>
          {status === "rejected"
            ? "Your seller registration was rejected"
            : "Your seller account is waiting for approval"}
        </h1>
        <StatusBadge status={status} />
        <p className="muted-text">
          {status === "rejected"
            ? "Please update your store profile and contact the admin to resubmit your request."
            : "You can log in, but product management and seller orders are locked until the admin approves your store."}
        </p>
        {status === "rejected" && rejectionReason && (
          <div className="approval-note">
            <strong>Rejection reason</strong>
            <p>{rejectionReason}</p>
          </div>
        )}
        <div className="hero-actions">
          <Link className="button-secondary" to="/seller/profile">
            Edit Store Profile
          </Link>
          <button className="button-danger" type="button" onClick={signOut}>
            Logout
          </button>
        </div>
      </div>
    </section>
  );
}

export default WaitingApproval;
