const statusLabels = {
  pending_payment: "Pending Payment",
  waiting_confirmation: "Waiting Seller Confirmation",
  processing: "Processing",
  shipped: "Shipped",
  completed: "Completed",
  cancelled: "Cancelled",
  unpaid: "Unpaid",
  waiting_verification: "Waiting Verification",
  paid: "Paid",
  rejected: "Rejected",
  refunded: "Refunded",
  pending: "Pending",
  pending_approval: "Pending Approval",
  verified: "Verified",
  active: "Active",
  inactive: "Inactive",
  deleted: "Deleted",
  sold_out: "Sold Out",
  unknown: "Unknown Status",
};

function formatFallbackLabel(status) {
  return status
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function StatusBadge({ status }) {
  const normalizedStatus = String(status || "unknown").toLowerCase();
  const label = statusLabels[normalizedStatus] || formatFallbackLabel(normalizedStatus);

  return <span className={`status-badge status-${normalizedStatus}`}>{label}</span>;
}

export default StatusBadge;
export { statusLabels };
