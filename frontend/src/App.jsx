import { useEffect, useState } from "react";
import "./App.css";
import Admin from "./Admin";
import Auth from "./Auth";

const API_URL =
  "https://nexcart-backend-jlt2.onrender.com/api/products";

const ORDER_API_URL =
  "https://nexcart-backend-jlt2.onrender.com/api/orders";

function App() {
  const [products, setProducts] = useState([]);

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem("nexcart");
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("nexcartUser")) || null;
    } catch {
      return null;
    }
  });

  const [showAuth, setShowAuth] = useState(false);
  const [checkoutAfterLogin, setCheckoutAfterLogin] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Products");
  const [showCart, setShowCart] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  // Track My Order states
  const [trackingOrderId, setTrackingOrderId] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    pincode: "",
  });

  useEffect(() => {
    localStorage.setItem("nexcart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Unable to fetch products");
        }

        const data = await response.json();
        setProducts(data);
      } catch (err) {
        setError(
          "Could not load products. Please check if the backend is running."
        );
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Successful login: preserve cart and continue checkout if requested
  function handleLogin(loggedInUser, token) {
    setUser(loggedInUser);
    localStorage.setItem("nexcartUser", JSON.stringify(loggedInUser));
    localStorage.setItem("nexcartToken", token);

    setShowAuth(false);
    alert(`Welcome to NexCart, ${loggedInUser.name}!`);

    if (checkoutAfterLogin) {
      setCheckoutAfterLogin(false);

      if (cart.length > 0) {
        setCustomer((previous) => ({
          ...previous,
          name: loggedInUser.name || previous.name,
          email: loggedInUser.email || previous.email,
        }));

        setShowCart(false);
        setOrderPlaced(false);
        setShowCheckout(true);
      } else {
        alert("Your cart is empty!");
      }
    }
  }

  function handleLogout() {
    localStorage.removeItem("nexcartUser");
    localStorage.removeItem("nexcartToken");

    setUser(null);
    setShowAdmin(false);

    alert("You have logged out successfully.");
  }

  // Admin Dashboard
  if (showAdmin && user?.role === "admin") {
    return (
      <div>
        <button
          onClick={() => setShowAdmin(false)}
          style={{
            margin: "20px",
            padding: "12px 20px",
            background: "#0f766e",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          ← Back to Store
        </button>

        <Admin />
      </div>
    );
  }

  const categories = [
    "All Products",
    ...new Set(products.map((product) => product.category)),
  ];

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.description.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All Products" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  function addToCart(product) {
    if (product.stock <= 0) {
      alert("This product is out of stock!");
      return;
    }

    const existingItem = cart.find((item) => item._id === product._id);

    if (existingItem && existingItem.quantity >= product.stock) {
      alert("You have reached the available stock limit!");
      return;
    }

    setCart((previousCart) => {
      const existing = previousCart.find((item) => item._id === product._id);

      if (existing) {
        return previousCart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });

    alert(`${product.name} added to cart successfully! 🛒`);
  }

  function increaseQuantity(productId) {
    setCart((previousCart) =>
      previousCart.map((item) =>
        item._id === productId && item.quantity < item.stock
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(productId) {
    setCart((previousCart) =>
      previousCart
        .map((item) =>
          item._id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(productId) {
    setCart((previousCart) =>
      previousCart.filter((item) => item._id !== productId)
    );
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Login required before checkout
  function openCheckout() {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    setShowCart(false);

    if (!user || !localStorage.getItem("nexcartToken")) {
      setCheckoutAfterLogin(true);
      setShowAuth(true);
      alert("Please Login or Register to continue checkout.");
      return;
    }

    setCustomer((previous) => ({
      ...previous,
      name: user.name || previous.name,
      email: user.email || previous.email,
    }));

    setOrderPlaced(false);
    setShowCheckout(true);
  }

  function handleCustomerChange(event) {
    const { name, value } = event.target;

    setCustomer((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Track an order using its Order ID
  async function trackOrder(event) {
    event.preventDefault();

    const orderId = trackingOrderId.trim();

    if (!orderId) {
      setTrackingError("Please enter your Order ID.");
      setTrackedOrder(null);
      return;
    }

    setTrackingLoading(true);
    setTrackingError("");
    setTrackedOrder(null);

    try {
      const response = await fetch(
        `${ORDER_API_URL}/${encodeURIComponent(orderId)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Order not found. Please check your Order ID.");
      }

      // Supports either a direct order response or { order: ... }
      const order = data.order || data;

      setTrackedOrder(order);
    } catch (err) {
      setTrackingError(
        err.message || "Unable to track order. Please try again."
      );
    } finally {
      setTrackingLoading(false);
    }
  }

  async function placeOrder(event) {
    event.preventDefault();

    if (cart.length === 0) {
      alert("Your cart is empty!");
      setShowCheckout(false);
      return;
    }

    const token = localStorage.getItem("nexcartToken");

    if (!user || !token) {
      setShowCheckout(false);
      setCheckoutAfterLogin(true);
      setShowAuth(true);
      alert("Please login to place your order.");
      return;
    }

    setPlacingOrder(true);

    try {
      const response = await fetch(ORDER_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customer,
          products: cart.map((item) => ({
            productId: item._id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
          totalAmount: cartTotal,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to place order");
      }

      setPlacedOrderId(data.order.orderId);
      setOrderPlaced(true);
      setCart([]);

      const productResponse = await fetch(API_URL);

      if (productResponse.ok) {
        const latestProducts = await productResponse.json();
        setProducts(latestProducts);
      }
    } catch (error) {
      alert(error.message || "Something went wrong. Please try again.");
    } finally {
      setPlacingOrder(false);
    }
  }

  function closeCheckout() {
    setShowCheckout(false);
    setOrderPlaced(false);
  }

  return (
    <div className="app">
      <div className="announcement">
        Welcome to NexCart — Smart Shopping, Better Living!
      </div>

      <nav className="navbar">
        <div className="logo">
          Nex<span>Cart</span>
        </div>

        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <button
          className="cart-button"
          onClick={() => setShowCart(true)}
        >
          🛒 Cart ({cartCount})
        </button>

        <button
          onClick={() =>
            document.getElementById("track-order")?.scrollIntoView({
              behavior: "smooth",
            })
          }
          style={navButtonStyle}
        >
          📦 Track Order
        </button>

        {user ? (
          <>
            <span style={{ color: "#0f766e", fontWeight: "bold" }}>
              Hi, {user.name}
            </span>

            {user.role === "admin" && (
              <button
                onClick={() => setShowAdmin(true)}
                style={navButtonStyle}
              >
                Admin Dashboard
              </button>
            )}

            <button onClick={handleLogout} style={navButtonStyle}>
              Logout
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setCheckoutAfterLogin(false);
              setShowAuth(true);
            }}
            style={navButtonStyle}
          >
            Login / Register
          </button>
        )}
      </nav>

      <section className="hero">
        <div>
          <p className="hero-tag">YOUR ONE-STOP SHOPPING DESTINATION</p>

          <h1>
            Discover Products.
            <br />
            <span>Shop Smarter.</span>
          </h1>

          <p>
            Explore amazing products at great prices with NexCart.
            Your shopping experience starts here.
          </p>

          <a href="#products" className="shop-button">
            Shop Now →
          </a>
        </div>
      </section>

      <section className="benefits">
        <div>🚚 Free Shipping</div>
        <div>🔒 Secure Shopping</div>
        <div>💎 Quality Products</div>
        <div>📦 Easy Ordering</div>
      </section>

      {/* Track My Order Section */}
      <section
        id="track-order"
        style={{
          maxWidth: "850px",
          margin: "50px auto",
          padding: "35px 25px",
          background: "#f0fdfa",
          borderRadius: "16px",
          border: "1px solid #ccfbf1",
          textAlign: "center",
        }}
      >
        <p className="section-tag">NEXCART ORDER TRACKING</p>
        <h2 style={{ color: "#134e4a", marginBottom: "10px" }}>
          Track Your Order 📦
        </h2>
        <p style={{ color: "#555", marginBottom: "25px" }}>
          Enter your Order ID to check your order status and details.
        </p>

        <form
          onSubmit={trackOrder}
          style={{
            display: "flex",
            gap: "12px",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            value={trackingOrderId}
            onChange={(event) => setTrackingOrderId(event.target.value)}
            placeholder="Enter Order ID (e.g. NC-1797357498948)"
            style={{
              flex: "1",
              minWidth: "220px",
              maxWidth: "500px",
              padding: "14px",
              border: "1px solid #99f6e4",
              borderRadius: "8px",
              fontSize: "15px",
            }}
          />

          <button
            type="submit"
            disabled={trackingLoading}
            style={{
              padding: "14px 25px",
              background: "#0f766e",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontWeight: "bold",
              cursor: trackingLoading ? "wait" : "pointer",
            }}
          >
            {trackingLoading ? "Searching..." : "Track Order"}
          </button>
        </form>

        {trackingError && (
          <p style={{ color: "#dc2626", marginTop: "20px" }}>
            {trackingError}
          </p>
        )}

        {trackedOrder && (
          <div
            style={{
              marginTop: "30px",
              padding: "25px",
              background: "white",
              borderRadius: "12px",
              textAlign: "left",
              boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
            }}
          >
            <h3 style={{ color: "#0f766e", marginBottom: "18px" }}>
              Order Details
            </h3>

            <p>
              <strong>Order ID:</strong>{" "}
              {trackedOrder.orderId || trackingOrderId}
            </p>

            <p style={{ marginTop: "10px" }}>
              <strong>Status:</strong>{" "}
              <span
                style={{
                  display: "inline-block",
                  padding: "5px 12px",
                  borderRadius: "20px",
                  background: "#fef3c7",
                  color: "#92400e",
                  fontWeight: "bold",
                }}
              >
                {trackedOrder.status || "Pending"}
              </span>
            </p>

            {trackedOrder.createdAt && (
              <p style={{ marginTop: "10px" }}>
                <strong>Order Date:</strong>{" "}
                {new Date(trackedOrder.createdAt).toLocaleString("en-IN")}
              </p>
            )}

            <hr style={{ margin: "20px 0", borderColor: "#e5e7eb" }} />

            <h4 style={{ marginBottom: "12px" }}>Customer Details</h4>

            <p>
              <strong>Name:</strong>{" "}
              {trackedOrder.customer?.name || "Not available"}
            </p>

            <p style={{ marginTop: "8px" }}>
              <strong>Email:</strong>{" "}
              {trackedOrder.customer?.email || "Not available"}
            </p>

            <p style={{ marginTop: "8px" }}>
              <strong>Phone:</strong>{" "}
              {trackedOrder.customer?.phone || "Not available"}
            </p>

            <p style={{ marginTop: "8px" }}>
              <strong>Delivery Address:</strong>{" "}
              {trackedOrder.customer?.address || "Not available"}
              {trackedOrder.customer?.city
                ? `, ${trackedOrder.customer.city}`
                : ""}
              {trackedOrder.customer?.pincode
                ? ` - ${trackedOrder.customer.pincode}`
                : ""}
            </p>

            <hr style={{ margin: "20px 0", borderColor: "#e5e7eb" }} />

            <h4 style={{ marginBottom: "12px" }}>Items Ordered</h4>

            {trackedOrder.products?.map((item, index) => (
              <div
                key={item.productId || item._id || index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "15px",
                  padding: "12px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span>
                  {item.name} × {item.quantity}
                </span>

                <strong>
                  ₹
                  {(
                    Number(item.price || 0) * Number(item.quantity || 0)
                  ).toLocaleString("en-IN")}
                </strong>
              </div>
            ))}

            <h3
              style={{
                textAlign: "right",
                marginTop: "20px",
                color: "#0f766e",
              }}
            >
              Total: ₹
              {Number(trackedOrder.totalAmount || 0).toLocaleString("en-IN")}
            </h3>
          </div>
        )}
      </section>

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <p className="section-tag">OUR COLLECTION</p>
            <h2>Featured Products</h2>
            <p>Find something you'll love.</p>
          </div>
        </div>

        <div className="categories">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "active" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {loading && <p className="status-message">Loading products...</p>}
        {error && <p className="status-message error">{error}</p>}

        {!loading && !error && filteredProducts.length === 0 && (
          <p className="status-message">No products found.</p>
        )}

        <div className="product-grid">
          {filteredProducts.map((product) => (
            <div
              className="product-card"
              key={product._id}
              onClick={() => setSelectedProduct(product)}
              style={{ cursor: "pointer" }}
            >
              <img
                src={
                  product.image ||
                  "https://placehold.co/400x300?text=NexCart+Product"
                }
                alt={product.name}
              />

              <div className="product-info">
                <span className="product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p className="product-description">{product.description}</p>

                <div className="product-bottom">
                  <div>
                    <h4>₹{product.price.toLocaleString("en-IN")}</h4>
                    <small>
                      {product.stock > 0
                        ? `${product.stock} available`
                        : "Out of stock"}
                    </small>
                  </div>

                  <button
                    className="add-button"
                    disabled={product.stock <= 0}
                    onClick={(event) => {
                      event.stopPropagation();
                      addToCart(product);
                    }}
                  >
                    {product.stock > 0 ? "Add to Cart +" : "Out of Stock"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="newsletter">
        <h2>Shopping made simple.</h2>
        <p>Discover your favorites with NexCart.</p>
      </section>

      <footer>
        <div className="logo">
          Nex<span>Cart</span>
        </div>
        <p>© 2026 NexCart. All rights reserved.</p>
        <p>Smart Shopping, Better Living.</p>
      </footer>

      {selectedProduct && (
        <div
          className="product-details-overlay"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="product-details-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="product-details-close"
              onClick={() => setSelectedProduct(null)}
            >
              ✕
            </button>

            <img
              className="product-details-image"
              src={
                selectedProduct.image ||
                "https://placehold.co/600x450?text=NexCart+Product"
              }
              alt={selectedProduct.name}
            />

            <div className="product-details-info">
              <span className="product-category">
                {selectedProduct.category}
              </span>

              <h2>{selectedProduct.name}</h2>
              <p>{selectedProduct.description}</p>
              <h3>₹{selectedProduct.price.toLocaleString("en-IN")}</h3>

              <p className="product-details-stock">
                Available Stock: {selectedProduct.stock}
              </p>

              <button
                className="add-button product-details-add"
                disabled={selectedProduct.stock <= 0}
                onClick={() => addToCart(selectedProduct)}
              >
                {selectedProduct.stock > 0
                  ? "🛒 Add to Cart"
                  : "Out of Stock"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCart && (
        <div
          className="cart-overlay"
          onClick={() => setShowCart(false)}
        >
          <div
            className="cart-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cart-header">
              <h2>Your Shopping Cart</h2>
              <button onClick={() => setShowCart(false)}>✕</button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-cart">Your cart is empty 🛒</p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item._id}>
                      <img src={item.image} alt={item.name} />

                      <div className="cart-item-info">
                        <h3>{item.name}</h3>
                        <p>₹{item.price.toLocaleString("en-IN")}</p>

                        <div className="quantity-controls">
                          <button onClick={() => decreaseQuantity(item._id)}>
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => increaseQuantity(item._id)}
                            disabled={item.quantity >= item.stock}
                          >
                            +
                          </button>
                        </div>

                        <button
                          className="remove-button"
                          onClick={() => removeFromCart(item._id)}
                        >
                          Remove
                        </button>
                      </div>

                      <strong>
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="cart-footer">
                  <h3>Total: ₹{cartTotal.toLocaleString("en-IN")}</h3>
                  <button className="checkout-button" onClick={openCheckout}>
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showCheckout && (
        <div className="checkout-overlay">
          <div className="checkout-panel">
            {orderPlaced ? (
              <div className="order-success">
                <div className="success-icon">✓</div>
                <h2>Order Confirmed!</h2>
                <p>Thank you for shopping with NexCart, {customer.name}.</p>
                <p>Your order has been placed successfully!</p>
                <h3>Order ID: {placedOrderId}</h3>
                <p>Order Status: <strong>Pending</strong></p>
                <p className="demo-note">
                  Your order details have been saved to MongoDB.
                  Payment integration will be added in a future step.
                </p>

                <button
                  className="checkout-submit"
                  onClick={() => {
                    closeCheckout();
                    setTrackingOrderId(placedOrderId);
                    setTrackedOrder(null);
                    setTrackingError("");

                    setTimeout(() => {
                      document.getElementById("track-order")?.scrollIntoView({
                        behavior: "smooth",
                      });
                    }, 100);
                  }}
                >
                  📦 Track This Order
                </button>

                <button
                  className="checkout-submit"
                  style={{
                    marginTop: "10px",
                    background: "#334155",
                  }}
                  onClick={closeCheckout}
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              <>
                <div className="checkout-header">
                  <div>
                    <p className="section-tag">NEXCART CHECKOUT</p>
                    <h2>Delivery Details</h2>
                  </div>
                  <button className="checkout-close" onClick={closeCheckout}>
                    ✕
                  </button>
                </div>

                <form onSubmit={placeOrder}>
                  <div className="checkout-fields">
                    <label>
                      Full Name
                      <input
                        type="text"
                        name="name"
                        value={customer.name}
                        onChange={handleCustomerChange}
                        placeholder="Enter your full name"
                        required
                      />
                    </label>

                    <label>
                      Phone Number
                      <input
                        type="tel"
                        name="phone"
                        value={customer.phone}
                        onChange={handleCustomerChange}
                        placeholder="10-digit phone number"
                        pattern="[0-9]{10}"
                        required
                      />
                    </label>

                    <label>
                      Email Address
                      <input
                        type="email"
                        name="email"
                        value={customer.email}
                        onChange={handleCustomerChange}
                        placeholder="you@example.com"
                        required
                      />
                    </label>

                    <label className="checkout-full-width">
                      Delivery Address
                      <textarea
                        name="address"
                        value={customer.address}
                        onChange={handleCustomerChange}
                        placeholder="House number, street, area"
                        rows="3"
                        required
                      />
                    </label>

                    <label>
                      City
                      <input
                        type="text"
                        name="city"
                        value={customer.city}
                        onChange={handleCustomerChange}
                        placeholder="Your city"
                        required
                      />
                    </label>

                    <label>
                      PIN Code
                      <input
                        type="text"
                        name="pincode"
                        value={customer.pincode}
                        onChange={handleCustomerChange}
                        placeholder="6-digit PIN code"
                        pattern="[0-9]{6}"
                        required
                      />
                    </label>
                  </div>

                  <div className="checkout-order-summary">
                    <h3>Order Summary</h3>

                    {cart.map((item) => (
                      <div className="checkout-summary-item" key={item._id}>
                        <span>{item.name} × {item.quantity}</span>
                        <strong>
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    ))}

                    <div className="checkout-total">
                      <span>Total Amount</span>
                      <strong>₹{cartTotal.toLocaleString("en-IN")}</strong>
                    </div>
                  </div>

                  <p className="payment-note">
                    Payment integration will be added in a future step.
                  </p>

                  <button
                    type="submit"
                    className="checkout-submit"
                    disabled={placingOrder}
                  >
                    {placingOrder ? "Placing Order..." : "Place Order →"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {showAuth && (
        <Auth
          onLogin={handleLogin}
          onClose={() => {
            setShowAuth(false);
            setCheckoutAfterLogin(false);
          }}
        />
      )}
    </div>
  );
}

const navButtonStyle = {
  padding: "10px 16px",
  background: "#0f766e",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
};

export default App;
