import { Link } from "react-router-dom";

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function getProductImage(product) {
  const imagePath = product.image_url || product.image || product.thumbnail_url;

  if (!imagePath) {
    return null;
  }

  if (imagePath.startsWith("http")) {
    return imagePath;
  }

  const normalizedPath = imagePath.startsWith("/") ? imagePath : `/${imagePath}`;

  return `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"}${normalizedPath}`;
}

function getSellerName(product) {
  return (
    product.seller?.store_name ||
    product.seller?.name ||
    product.seller?.full_name ||
    product.store?.store_name ||
    product.store?.name ||
    product.seller_profile?.store_name ||
    product.seller_name ||
    product.store_name ||
    product.seller_store_name ||
    product.seller_full_name ||
    product.seller?.user?.full_name ||
    "UniNeeds Seller"
  );
}

function ProductCard({ product }) {
  const imageUrl = getProductImage(product);
  const productId = product.id || product.product_id;

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        {imageUrl ? (
          <img src={imageUrl} alt={product.name} />
        ) : (
          <div className="product-image-placeholder">UniNeeds</div>
        )}
      </div>
      <div className="product-card-body">
        <div>
          <p className="product-category">{product.category || "Other"}</p>
          <h2>{product.name}</h2>
          <p className="product-seller">{getSellerName(product)}</p>
        </div>
        <div className="product-meta">
          <strong>{formatCurrency(product.price)}</strong>
          <span>Stock {product.stock ?? 0}</span>
        </div>
        <Link className="button-secondary product-detail-link" to={`/buyer/products/${productId}`}>
          View details
        </Link>
      </div>
    </article>
  );
}

export default ProductCard;
export { formatCurrency, getProductImage, getSellerName };
