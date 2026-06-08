const APPROVAL_KEY = "unineeds_seller_approvals";

function readApprovalStore() {
  const raw = localStorage.getItem(APPROVAL_KEY);

  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(APPROVAL_KEY);
    return {};
  }
}

function writeApprovalStore(store) {
  localStorage.setItem(APPROVAL_KEY, JSON.stringify(store));
}

function getSellerApprovalStatus(user) {
  const email = user?.email;
  const store = readApprovalStore();
  const localStatus = email ? store[email]?.approval_status : null;

  return (
    user?.approval_status ||
    user?.seller?.approval_status ||
    user?.seller_status ||
    localStatus ||
    "approved"
  );
}

function getSellerRejectionReason(user) {
  const email = user?.email;
  const store = readApprovalStore();

  return (
    user?.rejection_reason ||
    user?.seller?.rejection_reason ||
    (email ? store[email]?.rejection_reason : "") ||
    ""
  );
}

function saveSellerApprovalRequest(sellerData) {
  const email = sellerData.email;

  if (!email) {
    return;
  }

  const store = readApprovalStore();
  store[email] = {
    ...store[email],
    ...sellerData,
    approval_status: "pending_approval",
    rejection_reason: "",
    requested_at: new Date().toISOString(),
  };
  writeApprovalStore(store);
}

function updateSellerApproval(email, approval_status, rejection_reason = "") {
  const store = readApprovalStore();

  if (!store[email]) {
    store[email] = { email };
  }

  store[email] = {
    ...store[email],
    approval_status,
    rejection_reason,
    reviewed_at: new Date().toISOString(),
  };
  writeApprovalStore(store);
}

function listSellerApprovalRequests() {
  const store = readApprovalStore();
  return Object.values(store).sort(
    (first, second) => new Date(second.requested_at || 0) - new Date(first.requested_at || 0)
  );
}

export {
  getSellerApprovalStatus,
  getSellerRejectionReason,
  listSellerApprovalRequests,
  saveSellerApprovalRequest,
  updateSellerApproval,
};
