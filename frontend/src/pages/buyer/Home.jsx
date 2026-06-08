import { useEffect, useMemo, useState } from "react";
import axiosClient from "../../api/axiosClient.js";
import ProductCard from "../../components/ProductCard.jsx";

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

function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchProducts() {
      setIsLoading(true);
      setError("");

      try {
        const response = await axiosClient.get("/products");
        const activeProducts = extractProducts(response.data).filter((product) => {
          const sellerApprovalStatus =
            product.seller?.approval_status ||
            product.store?.approval_status ||
            product.seller_approval_status ||
            "approved";

          return (
            (!product.status || product.status === "active") &&
            sellerApprovalStatus === "approved"
          );
        });

        if (isMounted) {
          setProducts(activeProducts);
        }
      } catch (caughtError) {
        const message =
          caughtError.response?.data?.message ||
          caughtError.response?.data?.detail ||
          "Produk gagal dimuat.";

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

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const uniqueCategories = products
      .map((product) => product.category)
      .filter(Boolean)
      .filter((item, index, array) => array.indexOf(item) === index);

    return ["all", ...uniqueCategories];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !keyword ||
        product.name?.toLowerCase().includes(keyword) ||
        product.description?.toLowerCase().includes(keyword) ||
        product.category?.toLowerCase().includes(keyword) ||
        product.seller?.store_name?.toLowerCase().includes(keyword) ||
        product.store_name?.toLowerCase().includes(keyword);
      const matchesCategory = category === "all" || product.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  return (
    <section className="catalog-page">
      <div className="catalog-header">
        <div>
          <p className="eyebrow">Buyer Home</p>
          <h1>Product Catalog</h1>
          <p className="muted-text">Find campus essentials from UniNeeds sellers.</p>
        </div>
      </div>

      <div className="catalog-toolbar">
        <label>
          Search
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "all" ? "All categories" : item}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading && <div className="state-box">Loading products...</div>}
      {!isLoading && error && <div className="state-box error-state">{error}</div>}
      {!isLoading && !error && filteredProducts.length === 0 && (
        <div className="state-box">
          <h2>No products found</h2>
          <p>Try changing the search keyword or category.</p>
        </div>
      )}
      {!isLoading && !error && filteredProducts.length > 0 && (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

export default Home;
