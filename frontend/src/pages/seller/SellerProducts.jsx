import { useEffect, useMemo, useState } from "react";
import axiosClient from "../../api/axiosClient.js";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import { formatCurrency, getProductImage } from "../../components/ProductCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

const initialForm = {
  name: "",
  description: "",
  price: "",
  stock: "",
  category: "",
  status: "active",
  image: null,
};

function extractProducts(responseData) {
  const payload = responseData?.data || responseData;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.items)) {
    return payload.items;
  }

  if (Array.isArray(payload?.products)) {
    return payload.products;
  }

  return [];
}

function extractProductId(responseData, fallbackId) {
  const payload = responseData?.data || responseData;
  return payload?.id || payload?.product?.id || fallbackId;
}

function ProductFormModal({
  isOpen,
  mode,
  form,
  error,
  isSubmitting,
  imagePreviewUrl,
  onChange,
  onFileChange,
  onClose,
  onSubmit,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <form className="product-form-modal" onSubmit={onSubmit}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">{mode === "edit" ? "Edit Product" : "Add Product"}</p>
            <h2>{mode === "edit" ? "Update product" : "New product"}</h2>
          </div>
          <button className="text-button" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="form-grid">
          <label>
            Product name
            <input name="name" value={form.name} onChange={onChange} required />
          </label>
          <label>
            Category
            <input
              name="category"
              placeholder="Recommended"
              value={form.category}
              onChange={onChange}
            />
          </label>
          <label>
            Price
            <input
              min="1"
              name="price"
              type="number"
              value={form.price}
              onChange={onChange}
              required
            />
          </label>
          <label>
            Stock
            <input
              min="0"
              name="stock"
              type="number"
              value={form.stock}
              onChange={onChange}
              required
            />
          </label>
        </div>

        <label>
          Status
          <select name="status" value={form.status} onChange={onChange}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="deleted">Deleted</option>
          </select>
        </label>

        <label>
          Description
          <textarea name="description" rows="4" value={form.description} onChange={onChange} />
        </label>

        <label>
          Product image
          <input accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" type="file" onChange={onFileChange} />
        </label>

        {imagePreviewUrl && (
          <div className="seller-image-preview">
            <img src={imagePreviewUrl} alt="Preview produk" />
          </div>
        )}

        {error && <p className="form-error">{error}</p>}

        <div className="dialog-actions">
          <button className="button-secondary" type="button" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </button>
          <button className="button-danger" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

function SellerProducts() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mode, setMode] = useState("add");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);

  const imagePreviewUrl = useMemo(() => {
    if (form.image) {
      return URL.createObjectURL(form.image);
    }

    return selectedProduct ? getProductImage(selectedProduct) : "";
  }, [form.image, selectedProduct]);

  useEffect(() => {
    return () => {
      if (form.image && imagePreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [form.image, imagePreviewUrl]);

  const fetchProducts = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await axiosClient.get("/seller/products");
      setProducts(extractProducts(response.data));
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Produk seller gagal dimuat.";

      setError(message);
      window.alert(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const openAddModal = () => {
    setMode("add");
    setSelectedProduct(null);
    setForm(initialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setMode("edit");
    setSelectedProduct(product);
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      stock: product.stock ?? "",
      category: product.category || "",
      status: product.status || "active",
      image: null,
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;

    if (file && !["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setFormError("Image must be jpg, jpeg, png, or webp.");
      window.alert("Image must be jpg, jpeg, png, or webp.");
      event.target.value = "";
      return;
    }

    setForm((current) => ({ ...current, image: file }));
  };

  const validateForm = () => {
    if (!form.name.trim()) {
      return "Product name is required.";
    }

    if (Number(form.price) <= 0) {
      return "Price must be greater than 0.";
    }

    if (Number(form.stock) < 0) {
      return "Stock cannot be less than 0.";
    }

    return "";
  };

  const uploadImage = async (productId) => {
    if (!form.image || !productId) {
      return;
    }

    const formData = new FormData();
    formData.append("file", form.image);
    formData.append("image", form.image);

    await axiosClient.post(`/seller/products/${productId}/image`, formData);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationMessage = validateForm();

    if (validationMessage) {
      setFormError(validationMessage);
      window.alert(validationMessage);
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      category: form.category.trim(),
    };

    setIsSubmitting(true);
    setFormError("");

    try {
      let productId = selectedProduct?.id;

      if (mode === "edit") {
        const response = await axiosClient.put(`/seller/products/${selectedProduct.id}`, payload);
        productId = extractProductId(response.data, selectedProduct.id);
      } else {
        const response = await axiosClient.post("/seller/products", payload);
        productId = extractProductId(response.data);
      }

      if (!productId) {
        throw new Error("Product was saved, but product_id was not found in the backend response.");
      }

      if (productId && form.status !== (selectedProduct?.status || "active")) {
        await axiosClient.patch(`/seller/products/${productId}/status`, { status: form.status });
      }

      await uploadImage(productId);
      window.alert(mode === "edit" ? "Product updated successfully." : "Product added successfully.");
      closeModal();
      await fetchProducts();
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Product failed to save.";

      setFormError(message);
      window.alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateStatus = async (product, status) => {
    setIsStatusUpdating(true);

    try {
      await axiosClient.patch(`/seller/products/${product.id}/status`, { status });
      window.alert(`Product status changed to ${status}.`);
      await fetchProducts();
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Product status failed to update.";

      window.alert(message);
    } finally {
      setIsStatusUpdating(false);
      setStatusConfirm(null);
    }
  };

  return (
    <section className="seller-products-page">
      <div className="seller-page-header">
        <div>
          <p className="eyebrow">Seller Products</p>
          <h1>Manage Products</h1>
          <p className="muted-text">Add, edit, upload images, and update product status.</p>
        </div>
        <button className="button-danger" type="button" onClick={openAddModal}>
          Add Product
        </button>
      </div>

      {isLoading && <div className="state-box">Loading seller products...</div>}
      {!isLoading && error && <div className="state-box error-state">{error}</div>}
      {!isLoading && !error && products.length === 0 && (
        <div className="state-box">
          <h2>No products yet</h2>
          <p>Add your first product to start selling.</p>
          <button className="button-secondary" type="button" onClick={openAddModal}>
            Add Product
          </button>
        </div>
      )}
      {!isLoading && !error && products.length > 0 && (
        <div className="seller-product-grid">
          {products.map((product) => {
            const imageUrl = getProductImage(product);

            return (
              <article className="seller-product-card" key={product.id}>
                <div className="product-image-wrap">
                  {imageUrl ? (
                    <img src={imageUrl} alt={product.name} />
                  ) : (
                    <div className="product-image-placeholder">UniNeeds</div>
                  )}
                </div>
                <div className="seller-product-body">
                  <div>
                    <p className="product-category">{product.category || "Other"}</p>
                    <h2>{product.name}</h2>
                  </div>
                  <div className="product-meta">
                    <strong>{formatCurrency(product.price)}</strong>
                    <span>Stock {product.stock ?? 0}</span>
                  </div>
                  <StatusBadge status={product.status || "active"} />
                  <div className="seller-product-actions">
                    <button className="button-secondary" type="button" onClick={() => openEditModal(product)}>
                      Edit
                    </button>
                    <select
                      value={product.status || "active"}
                      onChange={(event) =>
                        setStatusConfirm({ product, status: event.target.value })
                      }
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="deleted">Deleted</option>
                    </select>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProductFormModal
        isOpen={isModalOpen}
        mode={mode}
        form={form}
        error={formError}
        isSubmitting={isSubmitting}
        imagePreviewUrl={imagePreviewUrl}
        onChange={handleChange}
        onFileChange={handleFileChange}
        onClose={closeModal}
        onSubmit={handleSubmit}
      />
      <ConfirmDialog
        isOpen={Boolean(statusConfirm)}
        title="Update Product Status"
        message={`Are you sure you want to change this product status to ${statusConfirm?.status || ""}?`}
        confirmLabel="Update Status"
        isLoading={isStatusUpdating}
        onCancel={() => setStatusConfirm(null)}
        onConfirm={() => updateStatus(statusConfirm.product, statusConfirm.status)}
      />
    </section>
  );
}

export default SellerProducts;
