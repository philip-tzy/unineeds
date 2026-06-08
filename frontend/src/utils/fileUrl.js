function toBackendFileUrl(value) {
  if (!value) {
    return "";
  }

  if (value.startsWith("http") || value.startsWith("blob:")) {
    return value;
  }

  const normalizedPath = value.startsWith("/") ? value : `/${value}`;
  return `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"}${normalizedPath}`;
}

function getPaymentProofUrl(order) {
  const payment = order?.payment || {};
  const latestPayment = Array.isArray(order?.payments) ? order.payments[0] || {} : {};
  const proof =
    order?.payment_proof_url ||
    order?.payment_proof ||
    order?.payment_proof_path ||
    order?.proof_url ||
    order?.proof_path ||
    order?.proof_image_url ||
    payment?.proof_url ||
    payment?.proof ||
    payment?.proof_path ||
    payment?.proof_file_url ||
    payment?.proof_image_url ||
    payment?.image_url ||
    payment?.file_url ||
    payment?.payment_proof_url ||
    payment?.payment_proof ||
    payment?.payment_proof_path ||
    payment?.payment_proof_file ||
    payment?.payment_proof_image_url ||
    latestPayment?.proof_url ||
    latestPayment?.proof ||
    latestPayment?.proof_path ||
    latestPayment?.proof_file_url ||
    latestPayment?.proof_image_url ||
    latestPayment?.image_url ||
    latestPayment?.file_url ||
    latestPayment?.payment_proof_url ||
    latestPayment?.payment_proof ||
    latestPayment?.payment_proof_path ||
    latestPayment?.payment_proof_file ||
    latestPayment?.payment_proof_image_url;

  return toBackendFileUrl(proof);
}

function getQrisImageUrl(source) {
  const seller = source?.seller || source?.store || source?.seller_store || {};
  const payment = source?.payment || {};
  const qris =
    source?.qris_image_url ||
    source?.qris_url ||
    source?.qris_image ||
    source?.payment_qris_url ||
    seller?.qris_image_url ||
    seller?.qris_url ||
    seller?.qris_image ||
    seller?.payment_qris_url ||
    payment?.qris_image_url ||
    payment?.qris_url ||
    payment?.qris_image;

  return toBackendFileUrl(qris);
}

export { getPaymentProofUrl, getQrisImageUrl, toBackendFileUrl };
