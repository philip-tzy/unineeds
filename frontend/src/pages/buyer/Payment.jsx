import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatCurrency, getSellerName } from "../../components/ProductCard.jsx";
import { getQrisImageUrl } from "../../utils/fileUrl.js";

const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const maxFileSize = 2 * 1024 * 1024;

function extractOrder(responseData) {
  const payload = responseData?.data || responseData;
  return payload?.order || payload;
}

function getSeller(order) {
  return order?.seller || order?.store || order?.seller_store || {};
}

function getPaymentInstructions(order) {
  return (
    order?.payment_instructions ||
    order?.seller?.payment_instructions ||
    order?.store?.payment_instructions ||
    order?.seller_store?.payment_instructions ||
    "Instruksi pembayaran belum tersedia."
  );
}

function validateFile(file) {
  if (!file) {
    return "File bukti pembayaran wajib dipilih.";
  }

  if (!allowedTypes.includes(file.type)) {
    return "File harus berupa gambar jpg, jpeg, png, atau webp.";
  }

  if (file.size > maxFileSize) {
    return "Ukuran file maksimal 2MB.";
  }

  return "";
}

function Payment() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchOrder({ silent = false } = {}) {
      if (!silent) {
        setIsLoading(true);
      }
      setError("");

      try {
        const response = await axiosClient.get(`/orders/my/${orderId}`);

        if (isMounted) {
          setOrder(extractOrder(response.data));
        }
      } catch (caughtError) {
        const message =
          caughtError.response?.data?.message ||
          caughtError.response?.data?.detail ||
          "Detail order gagal dimuat.";

        if (isMounted) {
          setError(message);
          window.alert(message);
        }
      } finally {
        if (isMounted) {
          if (!silent) {
            setIsLoading(false);
          }
        }
      }
    }

    fetchOrder();
    const intervalId = window.setInterval(() => {
      fetchOrder({ silent: true });
    }, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [orderId]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    setPreviewUrl(nextPreviewUrl);

    return () => URL.revokeObjectURL(nextPreviewUrl);
  }, [file]);

  const sellerName = useMemo(() => {
    const seller = getSeller(order);
    return seller.store_name || seller.name || getSellerName(order || {});
  }, [order]);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    const validationMessage = validateFile(selectedFile);

    if (validationMessage && selectedFile) {
      setFile(null);
      setError(validationMessage);
      window.alert(validationMessage);
      event.target.value = "";
      return;
    }

    setError("");
    setFile(selectedFile);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    const validationMessage = validateFile(file);

    if (validationMessage) {
      setError(validationMessage);
      window.alert(validationMessage);
      return;
    }

    setIsUploading(true);
    setError("");

    try {
      const formData = new FormData();
      [
        "file",
        "payment_proof",
        "payment_proof_file",
        "proof",
        "proof_file",
        "proof_image",
        "upload_file",
        "image",
      ].forEach((fieldName) => {
        formData.append(fieldName, file);
      });

      await axiosClient.post(`/orders/my/${orderId}/payment-proof`, formData);

      window.alert("Bukti pembayaran berhasil diupload. Menunggu verifikasi seller.");
      navigate(`/buyer/orders/${orderId}`);
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Upload bukti pembayaran gagal.";

      setError(message);
      window.alert(message);
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return <div className="state-box">Memuat pembayaran...</div>;
  }

  if (error && !order) {
    return (
      <div className="state-box error-state">
        <p>{error}</p>
        <Link className="button-secondary" to="/buyer/orders">
          Kembali ke order
        </Link>
      </div>
    );
  }

  return (
    <section className="payment-page">
      <Link className="back-link" to={`/buyer/orders/${orderId}`}>
        Kembali ke detail order
      </Link>

      <div className="payment-layout">
        <div className="payment-info">
          <p className="eyebrow">Upload Pembayaran</p>
          <h1>{order.order_code || `Order #${order.id}`}</h1>
          <div className="detail-list">
            <div>
              <span>Total pembayaran</span>
              <strong>{formatCurrency(order.total_amount)}</strong>
            </div>
            <div>
              <span>Seller</span>
              <strong>{sellerName}</strong>
            </div>
            <div>
              <span>Status order</span>
              <StatusBadge status={order.order_status} />
            </div>
            <div>
              <span>Status payment</span>
              <StatusBadge status={order.payment_status || order.payment?.status || order.payment?.payment_status} />
            </div>
          </div>
          <div className="payment-instructions">
            <h2>Instruksi pembayaran seller</h2>
            <p>{getPaymentInstructions(order)}</p>
            {getQrisImageUrl(order) && (
              <div className="qris-preview">
                <img src={getQrisImageUrl(order)} alt="QRIS pembayaran seller" />
              </div>
            )}
          </div>
        </div>

        <form className="upload-panel" onSubmit={handleUpload}>
          <h2>Bukti Pembayaran</h2>
          <label>
            Upload file
            <input accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" type="file" onChange={handleFileChange} />
          </label>
          {previewUrl && (
            <div className="payment-preview">
              <img src={previewUrl} alt="Preview bukti pembayaran" />
            </div>
          )}
          {error && <p className="form-error">{error}</p>}
          <button className="button-danger" type="submit" disabled={isUploading}>
            {isUploading ? "Mengupload..." : "Upload Payment Proof"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Payment;
