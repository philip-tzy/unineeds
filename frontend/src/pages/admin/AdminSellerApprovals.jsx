import { useMemo, useState } from "react";
import StatusBadge from "../../components/StatusBadge.jsx";
import {
  listSellerApprovalRequests,
  updateSellerApproval,
} from "../../utils/sellerApproval.js";

function AdminSellerApprovals() {
  const [requests, setRequests] = useState(() => listSellerApprovalRequests());
  const [rejectingEmail, setRejectingEmail] = useState("");
  const [reason, setReason] = useState("");

  const pendingCount = useMemo(
    () => requests.filter((request) => request.approval_status === "pending_approval").length,
    [requests]
  );

  const refresh = () => setRequests(listSellerApprovalRequests());

  const approve = (email) => {
    updateSellerApproval(email, "approved");
    window.alert("Seller approved successfully.");
    refresh();
  };

  const reject = (email) => {
    if (!reason.trim()) {
      window.alert("Rejection reason is required.");
      return;
    }

    updateSellerApproval(email, "rejected", reason.trim());
    window.alert("Seller rejected successfully.");
    setRejectingEmail("");
    setReason("");
    refresh();
  };

  return (
    <section className="admin-page">
      <div className="catalog-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Seller Approvals</h1>
          <p className="muted-text">{pendingCount} seller request(s) waiting for review.</p>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="state-box">
          <h2>No seller requests yet</h2>
          <p>New seller registrations will appear here.</p>
        </div>
      ) : (
        <div className="approval-list">
          {requests.map((request) => (
            <article className="approval-request-card" key={request.email}>
              <div>
                <p className="product-category">{request.store_name || "Seller Store"}</p>
                <h2>{request.full_name || request.email}</h2>
                <p>{request.email}</p>
                <p>{request.store_description || "No store description provided."}</p>
                <StatusBadge status={request.approval_status} />
              </div>
              <div className="approval-actions">
                <button
                  className="button-danger"
                  type="button"
                  onClick={() => approve(request.email)}
                  disabled={request.approval_status === "approved"}
                >
                  Approve
                </button>
                {rejectingEmail === request.email ? (
                  <div className="reject-form">
                    <label>
                      Rejection reason
                      <textarea
                        rows="3"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                      />
                    </label>
                    <button className="button-secondary" type="button" onClick={() => reject(request.email)}>
                      Submit Rejection
                    </button>
                  </div>
                ) : (
                  <button
                    className="button-secondary"
                    type="button"
                    onClick={() => setRejectingEmail(request.email)}
                    disabled={request.approval_status === "rejected"}
                  >
                    Reject
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminSellerApprovals;
