
import { useEffect, useState } from "react";

const API_URL = "https://nexcart-backend-jlt2.onrender.com/api/orders";
const PRODUCT_API_URL = "https://nexcart-backend-jlt2.onrender.com/api/products";

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  category: "",
  image: "",
  stock: "",
};

function Admin() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [productLoading, setProductLoading] = useState(false);
  const [error, setError] = useState("");

  const [updatingOrder, setUpdatingOrder] = useState("");
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  function getAuthHeaders() {
    return {
      Authorization: `Bearer ${localStorage.getItem("nexcartToken")}`,
      "Content-Type": "application/json",
    };
  }

  // Fetch orders
  async function fetchOrders() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load orders");
      }

      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch (err) {
      setError(err.message || "Unable to load orders");
    } finally {
      setLoading(false);
    }
  }

  // Fetch products
  async function fetchProducts() {
    try {
      setProductLoading(true);

      const response = await fetch(PRODUCT_API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load products");
      }

      setProducts(Array.isArray(data) ? data : data.products || []);
    } catch (err) {
      alert(err.message || "Unable to load products");
    } finally {
      setProductLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
    fetchProducts();
  }, []);

  // Update order status
  async function updateStatus(orderId, newStatus) {
    try {
      setUpdatingOrder(orderId);

      const response = await fetch(`${API_URL}/${orderId}/status`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Status update failed");
      }

      alert("Order status updated successfully!");
      await fetchOrders();
    } catch (err) {
      alert(err.message || "Could not update order status");
    } finally {
      setUpdatingOrder("");
    }
  }

  // Form input handler
  function handleProductChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Add or update product
  async function saveProduct(event) {
    event.preventDefault();

    try {
      setSavingProduct(true);

      const productData = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        category: form.category.trim(),
        image: form.image.trim(),
        stock: Number(form.stock),
      };

      if (
        !productData.name ||
        !productData.category ||
        productData.price < 0 ||
        productData.stock < 0 ||
        form.price === "" ||
        form.stock === ""
      ) {
        alert("Please enter valid product details.");
        return;
      }

      const url = editingId
        ? `${PRODUCT_API_URL}/${editingId}`
        : PRODUCT_API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(productData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Product save failed");
      }

      alert(
        editingId
          ? "Product updated successfully!"
          : "Product added successfully!"
      );

      setForm(emptyProduct);
      setEditingId("");

      await fetchProducts();
    } catch (err) {
      alert(err.message || "Could not save product");
    } finally {
      setSavingProduct(false);
    }
  }

  // Start editing
  function editProduct(product) {
    setEditingId(product._id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      category: product.category || "",
      image: product.image || "",
      stock: product.stock ?? "",
    });

    document.getElementById("product-form")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  // Cancel editing
  function cancelEdit() {
    setEditingId("");
    setForm(emptyProduct);
  }

  // Delete product
  async function deleteProduct(productId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${PRODUCT_API_URL}/${productId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Product deletion failed");
      }

      alert("Product deleted successfully!");

      if (editingId === productId) {
        cancelEdit();
      }

      await fetchProducts();
    } catch (err) {
      alert(err.message || "Could not delete product");
    }
  }

  const totalRevenue = orders.reduce(
    (total, order) => total + (order.totalAmount || 0),
    0
  );

  const statusColors = {
    Pending: "#f59e0b",
    Processing: "#2563eb",
    Shipped: "#7c3aed",
    Delivered: "#059669",
    Cancelled: "#dc2626",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "30px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1200px", margin: "auto" }}>
        {/* Dashboard Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "25px",
          }}
        >
          <div>
            <h1 style={{ color: "#0f172a", marginBottom: "8px" }}>
              NexCart Admin Dashboard
            </h1>
            <p style={{ color: "#64748b" }}>
              Manage products, customer orders, and deliveries
            </p>
          </div>

          <button onClick={fetchOrders} style={buttonStyle}>
            ↻ Refresh Orders
          </button>
        </div>

        {/* Statistics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "20px",
            marginBottom: "30px",
          }}
        >
          <div style={statCard}>
            <p style={statLabel}>Total Orders</p>
            <h2 style={statNumber}>{orders.length}</h2>
          </div>

          <div style={statCard}>
            <p style={statLabel}>Total Order Value</p>
            <h2 style={statNumber}>
              ₹{totalRevenue.toLocaleString("en-IN")}
            </h2>
          </div>

          <div style={statCard}>
            <p style={statLabel}>Pending Orders</p>
            <h2 style={statNumber}>
              {orders.filter((order) => order.status === "Pending").length}
            </h2>
          </div>

          <div style={statCard}>
            <p style={statLabel}>Delivered Orders</p>
            <h2 style={statNumber}>
              {orders.filter((order) => order.status === "Delivered").length}
            </h2>
          </div>
        </div>

        {/* Product Form */}
        <div
          id="product-form"
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "14px",
            marginBottom: "30px",
            boxShadow: "0 3px 12px rgba(0,0,0,0.05)",
          }}
        >
          <h2 style={{ color: "#0f766e", marginTop: 0 }}>
            {editingId ? "Edit Product" : "Add New Product"}
          </h2>

          <form onSubmit={saveProduct}>
            <div style={formGrid}>
              <input
                name="name"
                placeholder="Product Name"
                value={form.name}
                onChange={handleProductChange}
                required
                style={inputStyle}
              />

              <input
                name="category"
                placeholder="Category"
                value={form.category}
                onChange={handleProductChange}
                required
                style={inputStyle}
              />

              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                placeholder="Price (₹)"
                value={form.price}
                onChange={handleProductChange}
                required
                style={inputStyle}
              />

              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                placeholder="Available Stock"
                value={form.stock}
                onChange={handleProductChange}
                required
                style={inputStyle}
              />

              <input
                name="image"
                placeholder="Product Image URL"
                value={form.image}
                onChange={handleProductChange}
                style={inputStyle}
              />
            </div>

            <textarea
              name="description"
              placeholder="Product Description"
              value={form.description}
              onChange={handleProductChange}
              rows="4"
              style={{
                ...inputStyle,
                width: "100%",
                boxSizing: "border-box",
                marginTop: "15px",
                resize: "vertical",
              }}
            />

            <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
              <button
                type="submit"
                disabled={savingProduct}
                style={buttonStyle}
              >
                {savingProduct
                  ? "Saving..."
                  : editingId
                  ? "Update Product"
                  : "Add Product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  style={{
                    ...buttonStyle,
                    background: "#64748b",
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Product List */}
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "14px",
            marginBottom: "35px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              alignItems: "center",
            }}
          >
            <h2 style={{ color: "#0f766e" }}>Product Management</h2>

            <button onClick={fetchProducts} style={buttonStyle}>
              ↻ Refresh Products
            </button>
          </div>

          {productLoading && <p>Loading products...</p>}

          {!productLoading && products.length === 0 && (
            <p style={{ color: "#64748b" }}>No products found.</p>
          )}

          {products.map((product) => (
            <div
              key={product._id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "15px",
                padding: "18px 0",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <div style={{ flex: 1, minWidth: "200px" }}>
                <h3 style={{ margin: "0 0 8px", color: "#0f172a" }}>
                  {product.name}
                </h3>

                <p style={{ margin: "5px 0", color: "#64748b" }}>
                  Category: {product.category}
                </p>

                <p style={{ margin: "5px 0", color: "#0f766e" }}>
                  Price: ₹{Number(product.price).toLocaleString("en-IN")}
                </p>

                <p style={{ margin: "5px 0", color: "#64748b" }}>
                  Available Stock: {product.stock}
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => editProduct(product)}
                  style={{
                    ...buttonStyle,
                    background: "#2563eb",
                  }}
                >
                  Edit
                </button>

                <button
                  onClick={() => deleteProduct(product._id)}
                  style={{
                    ...buttonStyle,
                    background: "#dc2626",
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Orders */}
        <h2 style={{ color: "#0f172a", marginBottom: "20px" }}>
          Customer Orders
        </h2>

        {loading && <p style={{ color: "#64748b" }}>Loading orders...</p>}

        {error && (
          <div
            style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: "15px",
              borderRadius: "10px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div
            style={{
              background: "white",
              padding: "30px",
              borderRadius: "12px",
              textAlign: "center",
              color: "#64748b",
            }}
          >
            <h3>No orders found</h3>
            <p>Orders placed by customers will appear here.</p>
          </div>
        )}

        {orders.map((order) => (
          <div
            key={order._id || order.orderId}
            style={{
              background: "white",
              borderRadius: "14px",
              padding: "25px",
              marginBottom: "25px",
              boxShadow: "0 3px 12px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "15px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "15px",
                marginBottom: "20px",
              }}
            >
              <div>
                <h3 style={{ margin: "0 0 8px", color: "#0f172a" }}>
                  Order ID: {order.orderId}
                </h3>

                <p style={{ color: "#64748b", margin: 0 }}>
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString("en-IN")
                    : "Order date unavailable"}
                </p>
              </div>

              <span
                style={{
                  background: statusColors[order.status] || "#64748b",
                  color: "white",
                  padding: "8px 15px",
                  borderRadius: "20px",
                  height: "fit-content",
                  fontWeight: "bold",
                }}
              >
                {order.status}
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "20px",
                marginBottom: "20px",
              }}
            >
              <div>
                <h4 style={{ color: "#0f766e" }}>Customer Details</h4>
                <p><strong>Name:</strong> {order.customer?.name}</p>
                <p><strong>Phone:</strong> {order.customer?.phone}</p>
                <p><strong>Email:</strong> {order.customer?.email}</p>
              </div>

              <div>
                <h4 style={{ color: "#0f766e" }}>Delivery Address</h4>
                <p>{order.customer?.address}</p>
                <p>
                  {order.customer?.city} - {order.customer?.pincode}
                </p>
              </div>
            </div>

            <h4 style={{ color: "#0f766e" }}>Ordered Products</h4>

            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  marginBottom: "20px",
                }}
              >
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    <th style={tableCell}>Product</th>
                    <th style={tableCell}>Price</th>
                    <th style={tableCell}>Quantity</th>
                    <th style={tableCell}>Subtotal</th>
                  </tr>
                </thead>

                <tbody>
                  {(order.products || []).map((item, index) => (
                    <tr key={item.productId || index}>
                      <td style={tableCell}>{item.name}</td>
                      <td style={tableCell}>
                        ₹{(item.price || 0).toLocaleString("en-IN")}
                      </td>
                      <td style={tableCell}>{item.quantity}</td>
                      <td style={tableCell}>
                        ₹{(
                          (item.price || 0) * (item.quantity || 0)
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "15px",
                borderTop: "1px solid #e2e8f0",
                paddingTop: "20px",
              }}
            >
              <h3 style={{ color: "#0f766e" }}>
                Total: ₹{(order.totalAmount || 0).toLocaleString("en-IN")}
              </h3>

              <div>
                <label style={{ fontWeight: "bold", marginRight: "10px" }}>
                  Update Status:
                </label>

                <select
                  value={order.status}
                  disabled={updatingOrder === order.orderId}
                  onChange={(event) =>
                    updateStatus(order.orderId, event.target.value)
                  }
                  style={{
                    padding: "10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    cursor: "pointer",
                  }}
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                {updatingOrder === order.orderId && (
                  <span style={{ marginLeft: "10px" }}>Updating...</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const buttonStyle = {
  padding: "12px 20px",
  background: "#0f766e",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const statCard = {
  background: "white",
  padding: "25px",
  borderRadius: "12px",
  boxShadow: "0 3px 12px rgba(0,0,0,0.05)",
};

const statLabel = {
  color: "#64748b",
  margin: "0 0 10px",
};

const statNumber = {
  color: "#0f766e",
  margin: 0,
};

const tableCell = {
  padding: "12px",
  borderBottom: "1px solid #e2e8f0",
  textAlign: "left",
};

const formGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "15px",
};

const inputStyle = {
  padding: "12px",
  borderRadius: "8px",
  border: "1px solid #cbd5e1",
  fontSize: "15px",
};

export default Admin;
