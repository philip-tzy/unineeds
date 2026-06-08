import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient.js";
import {
  formatCurrency,
  getProductImage,
  getSellerName,
} from "../../components/ProductCard.jsx";

function extractProduct(responseData) {
  const payload = responseData?.data || responseData;

  if (payload?.product) {
    return {
      ...payload.product,
      seller: payload.product.seller || payload.seller || payload.store,
      store_name:
        payload.product.store_name ||
        payload.seller?.store_name ||
        payload.store?.store_name,
    };
  }

  return payload;
}

function ProductDetail() {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchProduct() {
      setIsLoading(true);
      setError("");

      try {
        const response = await axiosClient.get(`/products/${productId}`);
        const nextProduct = extractProduct(response.data);

        if (isMounted) {
          setProduct(nextProduct);
          setQuantity(Number(nextProduct.stock || 0) > 0 ? 1 : 0);
        }
      } catch (caughtError) {
        const message =
          caughtError.response?.data?.message ||
          caughtError.response?.data?.detail ||
          "Detail produk gagal dimuat.";

        if (isMounted) {
          setError(message);
          window.alert(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchProduct();

    return () => {
      isMounted = false;
    };
  }, [productId]);

  const validateQuantity = () => {
    const stock = Number(product?.stock || 0);
    const selectedQuantity = Number(quantity);

    if (!selectedQuantity || selectedQuantity < 1) {
      return "Quantity must be at least 1.";
    }

    if (selectedQuantity > stock) {
      return `Quantity cannot exceed stock (${stock}).`;
    }

    return "";
  };

  const handleAddToCart = async () => {
    const validationMessage = validateQuantity();

    if (validationMessage) {
      window.alert(validationMessage);
      return;
    }

    setIsAdding(true);

    try {
      await axiosClient.post("/cart/items", {
        product_id: Number(product.id || product.product_id || productId),
        quantity: Number(quantity),
      });
      window.alert("Product added to cart.");
    } catch (caughtError) {
      const rawMessage =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Gagal menambahkan produk ke cart.";
      const message =
        typeof rawMessage === "string" && rawMessage.toLowerCase().includes("seller")
          ? "Cart can only contain products from one seller. Clear your cart first if you want to buy from another seller."
          : rawMessage;

      window.alert(message);
    } finally {
      setIsAdding(false);
    }
  };

  if (isLoading) {
    return <div className="state-box">Loading product details...</div>;
  }

  if (error || !product) {
    return (
      <div className="state-box error-state">
        <p>{error || "Product not found."}</p>
        <Link className="button-secondary" to="/buyer/home">
          Back to catalog
        </Link>
      </div>
    );
  }

  const imageUrl = getProductImage(product);
  const stock = Number(product.stock || 0);

  return (
    <section className="product-detail-page">
      <Link className="back-link" to="/buyer/home">
        Back to catalog
      </Link>
      <div className="product-detail-layout">
        <div className="product-detail-image">
          {imageUrl ? (
            <img src={imageUrl} alt={product.name} />
          ) : (
            <div className="product-image-placeholder">UniNeeds</div>
          )}
        </div>
        <div className="product-detail-info">
          <p className="product-category">{product.category || "Other"}</p>
          <h1>{product.name}</h1>
          <p className="product-seller">{getSellerName(product)}</p>
          <strong className="detail-price">{formatCurrency(product.price)}</strong>
          <p className="stock-line">Available stock: {stock}</p>
          <p className="detail-description">
            {product.description || "This product does not have a description yet."}
          </p>

          <div className="cart-panel">
            <label>
              Quantity
              <input
                min="1"
                max={stock}
                type="number"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                disabled={stock === 0}
              />
            </label>
            <button
              className="button-danger"
              type="button"
              onClick={handleAddToCart}
              disabled={stock === 0 || isAdding}
            >
              {isAdding ? "Adding..." : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProductDetail;
